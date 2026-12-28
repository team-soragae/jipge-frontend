import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router';
import type {
  ChatMessage,
  ConversationSummary,
  RetryPlan,
  StartConditions,
  TurnInput,
} from '@/features/chat/types';
import { SSE_DISCONNECTED } from '@/hooks/useEventStream';
import {
  EMPTY_PREFILL,
  describeConditions,
  prefillFromState,
  type StartPrefill,
} from '@/features/chat/conditions';
import type { TurnEventHandlers } from '@/features/chat/sseEvents';
import { errorMessage, toProblem } from '@/api/client';
import { Button } from '@/components/ui/Button';
import { useMe } from '@/features/auth/useMe';
import { CardPanel } from '@/features/chat/CardPanel';
import {
  createConversation,
  createTurn,
  fetchConversation,
  fetchMessages,
  type MessageItem,
} from '@/features/chat/chatApi';
import { ConversationList } from '@/features/chat/ConversationList';
import { MessageList } from '@/features/chat/MessageList';
import { StartPanel } from '@/features/chat/StartPanel';
import {
  CONVERSATIONS_KEY,
  useConversations,
  useDeleteConversation,
} from '@/features/chat/useConversations';
import { useTurnEvents } from '@/features/chat/useTurnEvents';
import { ROUTES } from '@/constants/screens';
import { RiskCardContext } from '@/features/risk/riskCardContext';

let localId = 0;
const nextId = (prefix: string) => `${prefix}_local_${++localId}`;

const toChatMessages = (items: MessageItem[]): ChatMessage[] =>
  items.map(({ id, role, content, status, components }) => ({
    id,
    role,
    content,
    status,
    components,
  }));

const chatPath = (conversationId: string) => `${ROUTES.chat}/${encodeURIComponent(conversationId)}`;

/**
 * S03 AI 대화창: 왼쪽 대화 목록, 가운데 대화, 오른쪽 카드·핀 영역(요구사항 1-2절, 화면설계서 4.4).
 * M1 연결: 첫 질문 때 POST /api/v1/conversations → POST /ai/v1/conversations/{id}/turns(202)
 * → useTurnEvents(eventsUrl)로 status·token·card·done·error를 답변 말풍선에 반영한다.
 * 대화가 만들어지면 주소를 /chat/{id}로 바꾸고, 그 주소로 직접 들어오거나 새로고침하면
 * GET /api/v1/conversations/{id}/messages로 기록을 다시 불러온다(회원만).
 * 새 대화 시작 화면: 회원은 대화를 먼저 만들어 state.conditions로 카드를 채우고, 카드 제출은 onboarding 턴으로 보낸다(#9).
 * 왼쪽 대화 목록: 회원만 GET /api/v1/conversations(최신순)로 보여 주고, 고르면 /chat/{id}로 열고, 삭제는 확인 후 DELETE(#8).
 * 기록에서 연 대화는 GET /api/v1/conversations/{id}로 조건 버전(stateVersion)과 제목을 함께 받는다.
 * 핀은 다음 단계(frontend #12)에서 붙인다.
 */
export function ChatPage() {
  const { conversationId: routeId = null } = useParams();
  const navigate = useNavigate();
  const { isMember, isLoading: isMeLoading } = useMe();
  const queryClient = useQueryClient();
  const conversationList = useConversations(isMember);
  const deleteMutation = useDeleteConversation();
  /** 기록에서 연 대화의 제목(서버가 첫 질문으로 만든다). 없으면 첫 메시지로 대신한다. */
  const [title, setTitle] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [eventsUrl, setEventsUrl] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [isHistoryLoading, setIsHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);
  /** 조건 버전. onboarding 턴의 expectedStateVersion으로 보내고, done을 받으면 갱신한다. */
  const [stateVersion, setStateVersion] = useState<number | null>(null);
  /** 새 대화 시작 카드의 처음 값(회원 프리필). null이면 아직 준비 중이다. */
  const [prefill, setPrefill] = useState<StartPrefill | null>(EMPTY_PREFILL);
  const isBusy = pendingId !== null || isHistoryLoading;

  /**
   * 지금 화면에 띄운 대화 id. 주소의 id와 다를 때만 기록을 불러온다.
   * 첫 질문으로 대화를 만들면 주소를 바꾸기 전에 이 값을 먼저 맞춰서, 받고 있는 답변을 기록 조회가 덮어쓰지 않게 한다.
   */
  const shownIdRef = useRef<string | null>(null);
  /** 기록 조회 순번. 응답이 오기 전에 화면이 바뀌면 늦게 온 응답을 버린다. */
  const loadSeqRef = useRef(0);
  /** 지금 진행 중인 턴의 입력. SSE error가 오면 "다시 시도" 방법을 만들 때 쓴다. */
  const turnRef = useRef<{ buildInput: (version: number) => TurnInput } | null>(null);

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
      // 새 카드가 이전 카드들을 대신하면(supersedes: 카드 ID 목록) 그 카드에 "이전 조건 기준"을 붙인다
      // (REQ-023, D-35, Agent 인터페이스 명세 6.1). 대화를 다시 열면 서버가 저장한 status(SUPERSEDED)로 같은 표시가 나온다.
      card.supersedes?.forEach(markSuperseded);
    },
    onDone: (data) => {
      updatePending(pendingId, (m) => ({ ...m, progressText: '', status: 'COMPLETE' }));
      setStateVersion(data.stateVersion);
      finishTurn();
      // 새 대화의 제목·순서가 바뀌었을 수 있다.
      void queryClient.invalidateQueries({ queryKey: CONVERSATIONS_KEY });
    },
    onError: (data) => {
      const turn = turnRef.current;
      let retry: RetryPlan | undefined;
      if (data.retryable && turn) {
        // 연결만 끊겼으면 같은 스트림을 다시 구독하고, 서버가 턴을 실패로 끝냈으면 새 턴으로 보낸다.
        retry =
          data.code === SSE_DISCONNECTED.code && eventsUrl
            ? { kind: 'resubscribe', eventsUrl }
            : { kind: 'send', clientMessageId: crypto.randomUUID(), buildInput: turn.buildInput };
      }
      updatePending(pendingId, (m) => ({
        ...m,
        progressText: '',
        status: 'PARTIAL',
        errorText: data.detail,
        retry,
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
    setTitle(null);
    setStateVersion(null);
    setPrefill(EMPTY_PREFILL);
    finishTurn();
    setIsHistoryLoading(false);
  };

  /**
   * 회원 프리필: 새 대화 시작 화면에서 대화를 먼저 만들고 응답의 state.conditions로 카드를 채운다
   * (화면설계서 4.4.2, 상태 설계서 2절). 주소는 첫 턴을 보낼 때 바꾼다.
   * 비회원은 프로필이 없어 빈 카드로 두고, 대화는 첫 턴 때 만든다.
   */
  useEffect(() => {
    if (routeId !== null || conversationId !== null || isMeLoading || !isMember) return;
    const seq = ++loadSeqRef.current;
    setPrefill(null);
    createConversation()
      .then((created) => {
        if (seq !== loadSeqRef.current) return;
        setConversationId(created.conversationId);
        setStateVersion(created.stateVersion);
        setPrefill(prefillFromState(created.state));
      })
      .catch(() => {
        // 빈 카드로 둔다. 제출할 때 대화를 다시 만든다.
        if (seq === loadSeqRef.current) setPrefill(EMPTY_PREFILL);
      });
  }, [routeId, conversationId, isMeLoading, isMember]);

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
    setTitle(null);
    setStateVersion(null);
    setHistoryError(null);
    setIsHistoryLoading(true);

    // 기록과 함께 상세를 읽어 조건 버전을 맞춘다. 그래야 이어서 보낸 카드 제출(onboarding)이 409로 막히지 않는다.
    Promise.all([fetchMessages(routeId), fetchConversation(routeId)])
      .then(([res, detail]) => {
        if (seq !== loadSeqRef.current) return;
        setTitle(detail.title);
        setStateVersion(detail.stateVersion);
        setMessages(toChatMessages(res.messages));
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

  /**
   * 턴 하나를 보낸다. 내 말풍선(userText)과 빈 AI 말풍선을 먼저 그린 뒤 접수한다.
   * buildInput은 대화를 만든 뒤 부른다(onboarding은 그 대화의 stateVersion이 필요하다).
   */
  const sendTurn = (userText: string, buildInput: (version: number) => TurnInput) => {
    if (isBusy) return;

    const assistantId = nextId('msg');
    setMessages((prev) => [
      ...prev,
      { id: nextId('msg'), role: 'USER', content: userText, status: 'COMPLETE', components: [] },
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
    void acceptTurn(assistantId, crypto.randomUUID(), buildInput);
  };

  /** AI 말풍선 assistantId에 대해 턴을 접수하고 SSE 구독을 시작한다. 대화가 없으면 먼저 만든다. */
  const acceptTurn = async (
    assistantId: string,
    clientMessageId: string,
    buildInput: (version: number) => TurnInput,
  ) => {
    setPendingId(assistantId);
    turnRef.current = { buildInput };

    try {
      let id = conversationId;
      // 대화를 처음 만들었거나 프리필로 미리 만든 대화면 0. 기록에서 연 대화는 상세 조회의 값이다.
      let version = stateVersion ?? 0;
      if (!id) {
        // 프리필용으로 만들던 대화 응답이 늦게 오면 버린다(이 턴의 대화가 따로 생긴다).
        loadSeqRef.current += 1;
        const created = await createConversation();
        id = created.conversationId;
        version = created.stateVersion;
        setConversationId(id);
        setStateVersion(version);
      }
      if (routeId !== id) {
        // 주소를 바꾸기 전에 화면 id를 먼저 맞춘다. 그래야 기록 조회가 다시 돌지 않는다.
        shownIdRef.current = id;
        // 새로고침해도 같은 대화가 열리게 주소에 남긴다. 뒤로가기 기록은 쌓지 않는다.
        void navigate(chatPath(id), { replace: true });
      }
      const turn = await createTurn(id, clientMessageId, buildInput(version));
      setEventsUrl(turn.eventsUrl);
    } catch (error) {
      // 응답이 없으면(네트워크) 다시 시도할 수 있다. 같은 clientMessageId로 보내면 턴이 두 번 생기지 않는다.
      const problem = toProblem(error);
      const isRetryable = problem ? problem.retryable : true;
      updatePending(assistantId, (m) => ({
        ...m,
        progressText: '',
        status: 'PARTIAL',
        errorText: errorMessage(error),
        retry: isRetryable ? { kind: 'send', clientMessageId, buildInput } : undefined,
      }));
      setPendingId(null);
    }
  };

  /** "다시 시도": 실패한 AI 말풍선을 비우고(받은 카드는 둔다) 같은 자리에서 다시 받는다. */
  const handleRetry = (message: ChatMessage) => {
    const { retry } = message;
    if (!retry || isBusy) return;
    updatePending(message.id, (m) => ({
      ...m,
      content: '',
      status: 'COMPLETE',
      errorText: undefined,
      retry: undefined,
      progressText: '다시 시도하고 있어요.',
    }));
    if (retry.kind === 'resubscribe') {
      setPendingId(message.id);
      setEventsUrl(retry.eventsUrl);
    } else {
      void acceptTurn(message.id, retry.clientMessageId, retry.buildInput);
    }
  };

  const handleAsk = (question: string) => {
    const text = question.trim();
    if (!text) return;
    sendTurn(text, () => ({ type: 'message', text }));
  };

  /** 새 대화 시작 카드 제출(Agent 인터페이스 명세 3.2·6.3). */
  const handleStart = (conditions: StartConditions) => {
    sendTurn(describeConditions(conditions), (expectedStateVersion) => ({
      type: 'onboarding',
      conditions,
      expectedStateVersion,
    }));
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    handleAsk(draft);
  };

  /**
   * 채팅 위험분석 카드의 분석이 끝나면 대화 메시지를 다시 불러와 결과 카드를 그린다(화면설계서 4.5).
   * 결과 카드는 입력 카드가 딸린 AI 메시지에 붙는다. 실패하면 화면을 그대로 둔다(결과는 S08 이력에 남는다).
   */
  const riskCard = {
    conversationId,
    onAnalyzed: () => {
      if (!conversationId) return;
      const seq = loadSeqRef.current;
      fetchMessages(conversationId)
        .then((res) => {
          if (seq === loadSeqRef.current) setMessages(toChatMessages(res.messages));
        })
        .catch(() => undefined);
    },
  };

  const handleNewChat = () => {
    if (isBusy) return;
    resetChat();
    setHistoryError(null);
    if (routeId !== null) void navigate(ROUTES.chat);
  };

  /** 목록에서 대화를 고르면 그 주소로 간다. 기록은 주소가 바뀌면 불러온다. */
  const handleSelect = (id: string) => {
    if (isBusy || id === conversationId) return;
    void navigate(chatPath(id));
  };

  /** 확인 후 삭제한다. 지금 보고 있는 대화를 지우면 새 대화 화면으로 간다(화면설계서 4.4.1). */
  const handleDelete = (target: ConversationSummary) => {
    if (isBusy || deleteMutation.isPending) return;
    const isConfirmed = window.confirm(
      `'${target.title ?? '새 대화'}' 대화를 삭제할까요?\n이 대화에서 고정한 핀 카드도 함께 삭제돼요.`,
    );
    if (!isConfirmed) return;
    deleteMutation.mutate(target.id, {
      onSuccess: () => {
        if (target.id === conversationId) handleNewChat();
      },
    });
  };
  const cards = messages.flatMap((m) => m.components);

  return (
    <div className="grid h-full grid-cols-[240px_minmax(0,1fr)_360px] max-xl:grid-cols-[minmax(0,1fr)_320px]">
      <div className="contents max-xl:hidden">
        <ConversationList
          isMember={isMember}
          conversations={conversationList.conversations}
          activeId={routeId}
          isLoading={conversationList.isLoading}
          errorText={
            deleteMutation.error
              ? errorMessage(deleteMutation.error)
              : conversationList.error
                ? errorMessage(conversationList.error)
                : null
          }
          hasMore={conversationList.hasNextPage}
          isLoadingMore={conversationList.isFetchingNextPage}
          isBusy={isBusy}
          deletingId={deleteMutation.isPending ? deleteMutation.variables : null}
          onNewChat={handleNewChat}
          onSelect={handleSelect}
          onDelete={handleDelete}
          onLoadMore={() => void conversationList.fetchNextPage()}
        />
      </div>
      <section className="grid min-h-0 grid-rows-[auto_minmax(0,1fr)_auto]">
        <div className="flex items-center justify-between px-[clamp(16px,4vw,48px)] py-2 text-sm text-mute">
          <span>{title ?? messages[0]?.content.slice(0, 24) ?? '새 대화'}</span>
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
            <RiskCardContext value={riskCard}>
              <MessageList messages={messages} onRetry={isBusy ? undefined : handleRetry} />
            </RiskCardContext>
          ) : prefill === null ? (
            <p className="mx-auto max-w-[720px] text-sm text-mute">새 대화를 준비하고 있어요.</p>
          ) : (
            <StartPanel
              // 프리필이 바뀌면(새 대화) 카드를 처음 값으로 다시 그린다.
              key={conversationId ?? 'new'}
              onAsk={handleAsk}
              onStart={handleStart}
              prefill={prefill}
              isBusy={isBusy}
            />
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
      <CardPanel cards={cards} isMember={isMember} canPin={!isBusy && conversationId !== null} />
    </div>
  );
}
