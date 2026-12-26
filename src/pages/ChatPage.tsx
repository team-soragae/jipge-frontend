import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router';
import type { ChatMessage } from '@/features/chat/types';
import type { TurnEventHandlers } from '@/features/chat/sseEvents';
import { errorMessage, toProblem } from '@/api/client';
import { Button } from '@/components/ui/Button';
import { useMe } from '@/features/auth/useMe';
import { CardPanel } from '@/features/chat/CardPanel';
import { createConversation, createTurn, fetchMessages } from '@/features/chat/chatApi';
import { ConversationList } from '@/features/chat/ConversationList';
import { MessageList } from '@/features/chat/MessageList';
import { StartPanel } from '@/features/chat/StartPanel';
import { useTurnEvents } from '@/features/chat/useTurnEvents';
import { ROUTES } from '@/constants/screens';

let localId = 0;
const nextId = (prefix: string) => `${prefix}_local_${++localId}`;

const chatPath = (conversationId: string) => `${ROUTES.chat}/${encodeURIComponent(conversationId)}`;

/**
 * S03 AI 대화창: 왼쪽 대화 목록, 가운데 대화, 오른쪽 카드·핀 영역(요구사항 1-2절, 화면설계서 4.4).
 * M1 연결: 첫 질문 때 POST /api/v1/conversations → POST /ai/v1/conversations/{id}/turns(202)
 * → useTurnEvents(eventsUrl)로 status·token·card·done·error를 답변 말풍선에 반영한다.
 * 대화가 만들어지면 주소를 /chat/{id}로 바꾸고, 그 주소로 직접 들어오거나 새로고침하면
 * GET /api/v1/conversations/{id}/messages로 기록을 다시 불러온다(회원만).
 * 대화 목록·핀은 다음 단계(frontend #8)에서 붙인다.
 */
export function ChatPage() {
  const { conversationId: routeId = null } = useParams();
  const navigate = useNavigate();
  const { isMember, isLoading: isMeLoading } = useMe();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [eventsUrl, setEventsUrl] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [isHistoryLoading, setIsHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const isBusy = pendingId !== null || isHistoryLoading;

  /**
   * 지금 화면에 띄운 대화 id. 주소의 id와 다를 때만 기록을 불러온다.
   * 첫 질문으로 대화를 만들면 주소를 바꾸기 전에 이 값을 먼저 맞춰서, 받고 있는 답변을 기록 조회가 덮어쓰지 않게 한다.
   */
  const shownIdRef = useRef<string | null>(null);
  /** 기록 조회 순번. 응답이 오기 전에 화면이 바뀌면 늦게 온 응답을 버린다. */
  const loadSeqRef = useRef(0);

  /** 지금 답변을 받는 AI 말풍선 하나만 고친다. */
  const updatePending = (id: string | null, update: (m: ChatMessage) => ChatMessage) => {
    if (!id) return;
    setMessages((prev) => prev.map((m) => (m.id === id ? update(m) : m)));
  };

  /** componentId 카드를 이전 조건 기준(SUPERSEDED)으로 바꾼다. 어느 말풍선에 있든 찾는다. */
  const markSuperseded = (componentId: string) =>
    setMessages((prev) =>
      prev.map((m) =>
        m.components.some((c) => c.componentId === componentId)
          ? {
              ...m,
              components: m.components.map((c) =>
                c.componentId === componentId ? { ...c, status: 'SUPERSEDED' } : c,
              ),
            }
          : m,
      ),
    );

  const finishTurn = () => {
    setPendingId(null);
    setEventsUrl(null);
  };

  const handlers: TurnEventHandlers = {
    onStatus: (data) => updatePending(pendingId, (m) => ({ ...m, progressText: data.message })),
    onToken: (data) =>
      updatePending(pendingId, (m) => ({ ...m, content: m.content + data.text, progressText: '' })),
    onCard: (card) => {
      updatePending(pendingId, (m) =>
        m.components.some((c) => c.componentId === card.componentId)
          ? m
          : { ...m, components: [...m.components, card] },
      );
      // 새 카드가 이전 카드를 대신하면(supersedes) 그 카드에 "이전 조건 기준"을 붙인다(REQ-023, D-35).
      // 대화를 다시 열면 서버가 저장한 status(SUPERSEDED)로 같은 표시가 나온다.
      if (card.supersedes) markSuperseded(card.supersedes);
    },
    onDone: () => {
      updatePending(pendingId, (m) => ({ ...m, progressText: '', status: 'COMPLETE' }));
      finishTurn();
    },
    onError: (data) => {
      updatePending(pendingId, (m) => ({
        ...m,
        progressText: '',
        status: 'PARTIAL',
        errorText: data.detail,
      }));
      finishTurn();
    },
  };

  useTurnEvents(eventsUrl, handlers);

  /** 빈 새 대화로 되돌린다. 진행 중이던 기록 조회 응답은 버린다. */
  const resetChat = () => {
    loadSeqRef.current += 1;
    shownIdRef.current = null;
    setMessages([]);
    setConversationId(null);
    finishTurn();
    setIsHistoryLoading(false);
  };

  // 주소의 대화 id가 화면과 다를 때(직접 진입·새로고침·다른 대화 주소로 이동)만 기록을 불러온다.
  useEffect(() => {
    if (routeId === shownIdRef.current) return;
    if (routeId === null) {
      // 헤더의 대화 메뉴 등으로 /chat에 다시 들어왔다.
      resetChat();
      return;
    }
    if (isMeLoading) return;
    // 비회원은 기록 조회를 하지 않는다(대화 기록은 회원 전용).
    if (!isMember) return;

    const seq = ++loadSeqRef.current;
    shownIdRef.current = routeId;
    setMessages([]);
    setConversationId(routeId);
    setHistoryError(null);
    setIsHistoryLoading(true);

    fetchMessages(routeId)
      .then((res) => {
        if (seq !== loadSeqRef.current) return;
        setMessages(
          res.messages.map(({ id, role, content, status, components }) => ({
            id,
            role,
            content,
            status,
            components,
          })),
        );
      })
      .catch((error: unknown) => {
        if (seq !== loadSeqRef.current) return;
        setHistoryError(errorMessage(error));
        const status = toProblem(error)?.status;
        if (status === 403 || status === 404) {
          // 없거나 볼 수 없는 대화면 새 대화 화면으로 보낸다. 오류 문구는 남긴다.
          shownIdRef.current = null;
          setConversationId(null);
          void navigate(ROUTES.chat, { replace: true });
        }
      })
      .finally(() => {
        if (seq === loadSeqRef.current) setIsHistoryLoading(false);
      });
    // resetChat·navigate는 렌더마다 새로 만들어지지만 기록 조회 조건과 무관하다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeId, isMeLoading, isMember]);

  const handleAsk = async (question: string) => {
    const text = question.trim();
    if (!text || isBusy) return;

    const assistantId = nextId('msg');
    setMessages((prev) => [
      ...prev,
      { id: nextId('msg'), role: 'USER', content: text, status: 'COMPLETE', components: [] },
      {
        id: assistantId,
        role: 'ASSISTANT',
        content: '',
        status: 'COMPLETE',
        components: [],
        progressText: '질문을 보내고 있어요.',
      },
    ]);
    setDraft('');
    setHistoryError(null);
    setPendingId(assistantId);

    try {
      let id = conversationId;
      if (!id) {
        id = (await createConversation()).conversationId;
        // 주소를 바꾸기 전에 화면 id를 먼저 맞춘다. 그래야 기록 조회가 다시 돌지 않는다.
        shownIdRef.current = id;
        setConversationId(id);
        // 새로고침해도 같은 대화가 열리게 주소에 남긴다. 뒤로가기 기록은 쌓지 않는다.
        void navigate(chatPath(id), { replace: true });
      }
      const turn = await createTurn(id, crypto.randomUUID(), text);
      setEventsUrl(turn.eventsUrl);
    } catch (error) {
      updatePending(assistantId, (m) => ({
        ...m,
        progressText: '',
        status: 'PARTIAL',
        errorText: errorMessage(error),
      }));
      setPendingId(null);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void handleAsk(draft);
  };

  const handleNewChat = () => {
    if (isBusy) return;
    resetChat();
    setHistoryError(null);
    if (routeId !== null) void navigate(ROUTES.chat);
  };
  const cards = messages.flatMap((m) => m.components);

  return (
    <div className="grid h-full grid-cols-[240px_minmax(0,1fr)_360px] max-xl:grid-cols-[minmax(0,1fr)_320px]">
      <div className="contents max-xl:hidden">
        <ConversationList
          isMember={isMember}
          conversations={[]}
          activeId={conversationId}
          onNewChat={handleNewChat}
        />
      </div>
      <section className="grid min-h-0 grid-rows-[auto_minmax(0,1fr)_auto]">
        <div className="flex items-center justify-between px-[clamp(16px,4vw,48px)] py-2 text-sm text-mute">
          <span>{messages[0]?.content.slice(0, 24) ?? '새 대화'}</span>
          <Button variant="link" onClick={handleNewChat} disabled={isBusy}>
            새 대화 시작
          </Button>
        </div>
        <div className="overflow-y-auto px-[clamp(16px,4vw,48px)] py-3">
          {historyError && (
            <p
              role="alert"
              className="mx-auto mb-3 max-w-[720px] rounded-2xl bg-sand px-4 py-3 text-sm font-semibold text-bad"
            >
              {historyError}
            </p>
          )}
          {isHistoryLoading ? (
            <p className="mx-auto max-w-[720px] text-sm text-mute">지난 대화를 불러오고 있어요.</p>
          ) : messages.length ? (
            <MessageList messages={messages} />
          ) : (
            <StartPanel onAsk={(q) => void handleAsk(q)} />
          )}
        </div>
        <form
          onSubmit={handleSubmit}
          className="border-t border-line px-[clamp(16px,4vw,48px)] pt-2 pb-3.5"
        >
          <div className="mx-auto flex max-w-[720px] gap-2">
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              aria-label="질문 입력"
              autoComplete="off"
              disabled={isBusy}
              placeholder={isBusy ? '답변을 만들고 있어요' : '독립 준비하면서 궁금한 걸 물어보세요'}
              className="min-h-12 flex-1 rounded-[14px] border-[1.5px] border-line px-4 text-base focus:border-coral focus:outline-none disabled:bg-sand/50"
            />
            <Button type="submit" variant="primary" disabled={isBusy || !draft.trim()}>
              보내기
            </Button>
          </div>
          {!isMember && (
            <p className="mx-auto mt-1.5 mb-0 max-w-[720px] text-xs text-mute">
              비회원은 질문을 10회까지 할 수 있어요. 대화는 24시간 동안 유지돼요.
            </p>
          )}
        </form>
      </section>
      <CardPanel cards={cards} pinnedCards={[]} isMember={isMember} />
    </div>
  );
}
