import { useState, type FormEvent } from 'react';
import type { ChatMessage } from '@/features/chat/types';
import { Button } from '@/components/ui/Button';
import { useMe } from '@/features/auth/useMe';
import { CardPanel } from '@/features/chat/CardPanel';
import { ConversationList } from '@/features/chat/ConversationList';
import { MessageList } from '@/features/chat/MessageList';
import { StartPanel } from '@/features/chat/StartPanel';

let localId = 0;
const nextId = (prefix: string) => `${prefix}_local_${++localId}`;

/**
 * S03 AI 대화창: 왼쪽 대화 목록, 가운데 대화, 오른쪽 카드·핀 영역(요구사항 1-2절).
 * 지금은 서버 연결 전이라 메시지를 화면에만 쌓는다.
 * 연결 후: POST /ai/v1/conversations/{id}/turns → useTurnEvents(eventsUrl)로 status·token·card·done·error 반영.
 */
export function ChatPage() {
  const { isMember } = useMe();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');

  const handleAsk = (question: string) => {
    const text = question.trim();
    if (!text) return;
    setMessages((prev) => [
      ...prev,
      { id: nextId('msg'), role: 'USER', content: text, status: 'COMPLETE', components: [] },
      {
        id: nextId('msg'),
        role: 'ASSISTANT',
        content: 'AI 서버와 연결되면 여기에 답변이 실시간으로 표시돼요.',
        status: 'COMPLETE',
        components: [],
      },
    ]);
    setDraft('');
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    handleAsk(draft);
  };

  const handleNewChat = () => setMessages([]);
  const cards = messages.flatMap((m) => m.components);

  return (
    <div className="grid h-full grid-cols-[240px_minmax(0,1fr)_360px] max-xl:grid-cols-[minmax(0,1fr)_320px]">
      <div className="contents max-xl:hidden">
        <ConversationList
          isMember={isMember}
          conversations={[]}
          activeId={null}
          onNewChat={handleNewChat}
        />
      </div>
      <section className="grid min-h-0 grid-rows-[auto_minmax(0,1fr)_auto]">
        <div className="flex items-center justify-between px-[clamp(16px,4vw,48px)] py-2 text-sm text-mute">
          <span>{messages[0]?.content.slice(0, 24) ?? '새 대화'}</span>
          <Button variant="link" onClick={handleNewChat}>
            새 대화 시작
          </Button>
        </div>
        <div className="overflow-y-auto px-[clamp(16px,4vw,48px)] py-3">
          {messages.length ? <MessageList messages={messages} /> : <StartPanel onAsk={handleAsk} />}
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
              placeholder="독립 준비하면서 궁금한 걸 물어보세요"
              className="min-h-12 flex-1 rounded-[14px] border-[1.5px] border-line px-4 text-base focus:border-coral focus:outline-none"
            />
            <Button type="submit" variant="primary" disabled={!draft.trim()}>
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
