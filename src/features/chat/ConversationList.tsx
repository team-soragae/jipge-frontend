import type { ConversationSummary } from '@/features/chat/types';
import { Button } from '@/components/ui/Button';

interface ConversationListProps {
  isMember: boolean;
  conversations: ConversationSummary[];
  activeId: string | null;
  onNewChat: () => void;
}

/** S03 왼쪽: 회원 대화 목록(최신순, REQ-060). 비회원은 목록 없이 안내만. */
export function ConversationList({
  isMember,
  conversations,
  activeId,
  onNewChat,
}: ConversationListProps) {
  return (
    <aside className="flex min-h-0 flex-col border-r border-line bg-sand/50 p-3">
      <Button variant="primary" className="mb-3 w-full" onClick={onNewChat}>
        새 대화
      </Button>
      <h2 className="mx-1 mb-2 text-xs font-bold text-mute">지난 대화</h2>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {!isMember && (
          <p className="mx-1 text-[13px] text-mute">
            로그인하면 대화가 저장되고 여기서 이어서 볼 수 있어요.
          </p>
        )}
        {isMember && conversations.length === 0 && (
          <p className="mx-1 text-[13px] text-mute">아직 저장된 대화가 없어요.</p>
        )}
        <ul className="m-0 list-none p-0">
          {conversations.map((c) => (
            <li key={c.id}>
              <button
                type="button"
                className={`w-full truncate rounded-lg px-2.5 py-2 text-left text-sm ${
                  c.id === activeId ? 'bg-white font-bold' : 'hover:bg-white'
                }`}
              >
                {c.title ?? '새 대화'}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </aside>
  );
}
