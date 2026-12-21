import { useState, type FormEvent } from 'react';
import type { ChatMessage } from '@/features/chat/types';
import type { TurnEventHandlers } from '@/features/chat/sseEvents';
import { errorMessage } from '@/api/client';
import { Button } from '@/components/ui/Button';
import { useMe } from '@/features/auth/useMe';
import { CardPanel } from '@/features/chat/CardPanel';
import { createConversation, createTurn } from '@/features/chat/chatApi';
import { ConversationList } from '@/features/chat/ConversationList';
import { MessageList } from '@/features/chat/MessageList';
import { StartPanel } from '@/features/chat/StartPanel';
import { useTurnEvents } from '@/features/chat/useTurnEvents';

let localId = 0;
const nextId = (prefix: string) => `${prefix}_local_${++localId}`;

/**
 * S03 AI 대화창: 왼쪽 대화 목록, 가운데 대화, 오른쪽 카드·핀 영역(요구사항 1-2절, 화면설계서 4.4).
 * M1 연결: 첫 질문 때 POST /api/v1/conversations → POST /ai/v1/conversations/{id}/turns(202)
 * → useTurnEvents(eventsUrl)로 status·token·card·done·error를 답변 말풍선에 반영한다.
 * 대화 목록·기록 조회·핀은 다음 단계(frontend #8)에서 붙인다.
 */
export function ChatPage() {
  const { isMember } = useMe();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [eventsUrl, setEventsUrl] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const isBusy = pendingId !== null;

  /** 지금 답변을 받는 AI 말풍선 하나만 고친다. */
  const updatePending = (id: string | null, update: (m: ChatMessage) => ChatMessage) => {
    if (!id) return;
    setMessages((prev) => prev.map((m) => (m.id === id ? update(m) : m)));
  };

  const finishTurn = () => {
    setPendingId(null);
    setEventsUrl(null);
  };

  const handlers: TurnEventHandlers = {
    onStatus: (data) => updatePending(pendingId, (m) => ({ ...m, progressText: data.message })),
    onToken: (data) =>
      updatePending(pendingId, (m) => ({ ...m, content: m.content + data.text, progressText: '' })),
    onCard: (card) =>
      updatePending(pendingId, (m) =>
        m.components.some((c) => c.componentId === card.componentId)
          ? m
          : { ...m, components: [...m.components, card] },
      ),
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
    setPendingId(assistantId);

    try {
      let id = conversationId;
      if (!id) {
        id = (await createConversation()).conversationId;
        setConversationId(id);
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
    setMessages([]);
    setConversationId(null);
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
          {messages.length ? (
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
