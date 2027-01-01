import { Link } from 'react-router';
import type { ConversationSummary } from '@/features/chat/types';
import { Button } from '@/components/ui/Button';
import { ROUTES } from '@/constants/screens';

interface ConversationListProps {
  isMember: boolean;
  conversations: ConversationSummary[];
  activeId: string | null;
  isLoading?: boolean;
  /** 목록을 못 읽었을 때 보여 줄 문구 */
  errorText?: string | null;
  hasMore?: boolean;
  isLoadingMore?: boolean;
  /** 대화를 고르거나 지울 수 없는 상태(답변을 받는 중) */
  isBusy?: boolean;
  deletingId?: string | null;
  onNewChat: () => void;
  onSelect: (id: string) => void;
  /** 없으면 삭제 버튼을 숨긴다(외부 테스트 모드) */
  onDelete?: (conversation: ConversationSummary) => void;
  onLoadMore?: () => void;
}

/** S03 왼쪽: 회원 대화 목록(최신순, REQ-060, 화면설계서 4.4.1). 비회원은 목록 없이 로그인 안내만. */
export function ConversationList({
  isMember,
  conversations,
  activeId,
  isLoading = false,
  errorText = null,
  hasMore = false,
  isLoadingMore = false,
  isBusy = false,
  deletingId = null,
  onNewChat,
  onSelect,
  onDelete,
  onLoadMore,
}: ConversationListProps) {
  return (
    <aside className="flex h-full min-h-0 flex-col p-4">
      <Button variant="primary" className="mb-3 w-full" onClick={onNewChat} disabled={isBusy}>
        새 대화
      </Button>
      <h2 className="mx-1 mb-2 text-xs font-bold text-mute">지난 대화</h2>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {!isMember && (
          <div className="mx-1 text-[13px] text-mute">
            <p className="mt-0 mb-2">로그인하면 대화가 저장돼요.</p>
            <Link
              to={`${ROUTES.login}?returnTo=${encodeURIComponent(ROUTES.chat)}`}
              className="font-semibold text-coral-ink"
            >
              로그인하기
            </Link>
          </div>
        )}
        {isMember && isLoading && <p className="mx-1 text-[13px] text-mute">불러오고 있어요.</p>}
        {isMember && errorText && (
          <p role="alert" className="mx-1 text-[13px] text-bad">
            {errorText}
          </p>
        )}
        {isMember && !isLoading && !errorText && conversations.length === 0 && (
          <p className="mx-1 text-[13px] text-mute">아직 대화가 없어요.</p>
        )}
        <ul className="m-0 list-none p-0">
          {conversations.map((c) => {
            const isActive = c.id === activeId;
            const title = c.title ?? '새 대화';
            return (
              <li key={c.id} className="group flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onSelect(c.id)}
                  disabled={isBusy || isActive}
                  aria-current={isActive ? 'page' : undefined}
                  className={`min-w-0 flex-1 truncate rounded-xl px-3 py-2.5 text-left text-sm ${
                    isActive
                      ? 'bg-glass-2 font-bold shadow-[inset_3px_0_0_var(--color-coral)]'
                      : 'hover:bg-glass'
                  }`}
                >
                  {title}
                </button>
                {onDelete && (
                  <button
                    type="button"
                    onClick={() => onDelete(c)}
                    disabled={isBusy || deletingId === c.id}
                    aria-label={`${title} 대화 삭제`}
                    className="shrink-0 rounded-md px-1.5 py-1 text-xs text-mute hover:bg-glass hover:text-bad disabled:opacity-40"
                  >
                    {deletingId === c.id ? '삭제 중' : '삭제'}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
        {isMember && hasMore && (
          <Button
            variant="link"
            className="mx-1 text-sm"
            onClick={onLoadMore}
            disabled={isLoadingMore}
          >
            {isLoadingMore ? '불러오고 있어요' : '더 보기'}
          </Button>
        )}
      </div>
    </aside>
  );
}
