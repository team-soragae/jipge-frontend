import type { MouseEvent } from 'react';
import { Link, NavLink, useMatch, useNavigate } from 'react-router';
import { errorMessage } from '@/api/client';
import { Icon, type IconName } from '@/components/ui/Icon';
import { ROUTES } from '@/constants/screens';
import { useMe } from '@/features/auth/useMe';
import { useChatBusy } from '@/features/chat/chatBusy';
import type { ConversationSummary } from '@/features/chat/types';
import { useConversations, useDeleteConversation } from '@/features/chat/useConversations';
import { SurveyLink } from '@/features/testMode/SurveyLink';
import { IS_TEST_MODE } from '@/features/testMode/testMode';
import { ThemeSwitcher } from '@/features/theme/ThemeSwitcher';

const TOOL_LINKS: { to: string; label: string; icon: IconName }[] = [
  { to: ROUTES.policy, label: '지원정책', icon: 'policy' },
  { to: ROUTES.region, label: '지역추천', icon: 'region' },
  { to: ROUTES.risk, label: '위험분석', icon: 'risk' },
];

const chatPath = (id: string) => `${ROUTES.chat}/${encodeURIComponent(id)}`;

const itemClass = (isActive: boolean, isCompact: boolean) =>
  `flex min-h-10 items-center gap-2.5 rounded-xl text-[15px] font-semibold ${
    isCompact ? 'w-10 justify-center' : 'px-2.5'
  } ${isActive ? 'bg-glass-2 text-ink shadow-[0_1px_4px_rgb(0_0_0/0.06)]' : 'text-ink hover:bg-glass'}`;

interface SidebarProps {
  /** 데스크톱에서 접었을 때: 아이콘만 있는 좁은 칸 */
  isCompact?: boolean;
  /** 데스크톱의 접기·펼치기 버튼 */
  onToggleCompact?: () => void;
  /** 메뉴를 고른 뒤(폰 서랍을 닫는 데 쓴다) */
  onNavigate?: () => void;
  /** 폰 서랍 닫기. 주면 맨 위 사이드바 아이콘 버튼이 접기 대신 서랍을 닫는다. */
  onClose?: () => void;
}

/**
 * 왼쪽 사이드바(ChatGPT 방식). 위: 로고·집게와 새 대화, 가운데: 도구 메뉴·최근 대화, 아래: 화면 모드·계정.
 * 데스크톱은 화면 왼쪽에 붙고, 좁은 화면은 사이드바 아이콘 버튼으로 여는 서랍 안에 같은 내용을 넣는다.
 */
export function Sidebar({ isCompact = false, onToggleCompact, onNavigate, onClose }: SidebarProps) {
  const { me, isMember } = useMe();
  const isChatBusy = useChatBusy();
  const navigate = useNavigate();
  const activeId = useMatch(`${ROUTES.chat}/:conversationId`)?.params.conversationId ?? null;
  const conversationList = useConversations(isMember);
  const deleteMutation = useDeleteConversation();

  // 답변을 받는 중에는 다른 대화로 옮기지 않는다.
  const guardChat = (e: MouseEvent<HTMLAnchorElement>, isBlocked = false) => {
    if (isChatBusy || isBlocked) {
      e.preventDefault();
      return;
    }
    onNavigate?.();
  };

  /** 확인 후 삭제한다. 보고 있는 대화를 지우면 새 대화 화면으로 간다(화면설계서 4.4.1). */
  const handleDelete = (target: ConversationSummary) => {
    if (isChatBusy || deleteMutation.isPending) return;
    const isConfirmed = window.confirm(
      `'${target.title ?? '새 대화'}' 대화를 삭제할까요?\n이 대화에서 고정한 핀 카드도 함께 삭제돼요.`,
    );
    if (!isConfirmed) return;
    deleteMutation.mutate(target.id, {
      onSuccess: () => {
        if (target.id === activeId) void navigate(ROUTES.chat);
      },
    });
  };

  const listError = deleteMutation.error ?? conversationList.error;
  const toggleLabel = onClose ? '메뉴 닫기' : isCompact ? '사이드바 펼치기' : '사이드바 접기';

  return (
    <div className={`flex h-full min-h-0 flex-col ${isCompact ? 'items-center px-2 py-3' : 'p-3'}`}>
      <div className={`mb-3 flex items-center ${isCompact ? 'justify-center' : 'justify-between'}`}>
        {!isCompact && (
          <Link
            to={ROUTES.main}
            onClick={onNavigate}
            className="flex min-h-10 items-center px-2 text-[20px] font-extrabold tracking-tight text-coral"
            aria-label="집게 홈"
          >
            <span aria-hidden="true">집게</span>
          </Link>
        )}
        {(onClose ?? onToggleCompact) && (
          <button
            type="button"
            onClick={onClose ?? onToggleCompact}
            aria-label={toggleLabel}
            title={toggleLabel}
            className="grid size-10 place-items-center rounded-xl text-mute hover:bg-glass hover:text-ink"
          >
            <Icon name="sidebar" />
          </button>
        )}
      </div>

      <nav
        aria-label="주요 메뉴"
        className={`grid gap-0.5 ${isCompact ? 'justify-items-center' : ''}`}
      >
        {/* 새 대화(ChatGPT의 "새 채팅"). 대화 중에 누르면 빈 새 대화로 간다. 빈 새 대화일 때만 강조(end). */}
        <NavLink
          to={ROUTES.chat}
          end
          onClick={(e) => guardChat(e)}
          aria-label={isCompact ? '집게와 새 대화' : undefined}
          title={isCompact ? '집게와 새 대화' : undefined}
          className={({ isActive }) =>
            `${itemClass(false, isCompact)} ${isActive ? 'bg-coral-soft text-coral-ink' : ''}`
          }
        >
          <span className="text-coral-ink">
            <Icon name="chat" />
          </span>
          {!isCompact && '집게와 새 대화'}
        </NavLink>
        {TOOL_LINKS.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            onClick={onNavigate}
            aria-label={isCompact ? link.label : undefined}
            title={isCompact ? link.label : undefined}
            className={({ isActive }) => itemClass(isActive, isCompact)}
          >
            <Icon name={link.icon} />
            {!isCompact && link.label}
          </NavLink>
        ))}
      </nav>

      {isCompact ? (
        <div className="flex-1" />
      ) : (
        <div className="mt-5 flex min-h-0 flex-1 flex-col">
          <h2 className="mx-2.5 mt-0 mb-1.5 text-xs font-bold text-mute">최근 대화</h2>
          <div className="min-h-0 flex-1 overflow-y-auto">
            {!isMember && (
              <p className="mx-2.5 my-0 text-[13px] text-mute">로그인하면 대화가 저장돼요.</p>
            )}
            {isMember && conversationList.isLoading && (
              <p className="mx-2.5 my-0 text-[13px] text-mute">불러오고 있어요.</p>
            )}
            {isMember && listError && (
              <p role="alert" className="mx-2.5 my-0 text-[13px] text-bad">
                {errorMessage(listError)}
              </p>
            )}
            {isMember &&
              !conversationList.isLoading &&
              !listError &&
              conversationList.conversations.length === 0 && (
                <p className="mx-2.5 my-0 text-[13px] text-mute">아직 대화가 없어요.</p>
              )}
            <ul className="m-0 list-none p-0">
              {conversationList.conversations.map((c) => {
                const isActive = c.id === activeId;
                const title = c.title ?? '새 대화';
                return (
                  <li key={c.id} className="group flex items-center gap-1">
                    <Link
                      to={chatPath(c.id)}
                      onClick={(e) => guardChat(e, isActive)}
                      aria-current={isActive ? 'page' : undefined}
                      aria-disabled={isChatBusy && !isActive ? true : undefined}
                      className={`min-w-0 flex-1 truncate rounded-xl px-2.5 py-2 text-sm ${
                        isActive ? 'bg-glass-2 font-bold' : 'hover:bg-glass'
                      } ${isChatBusy && !isActive ? 'cursor-not-allowed opacity-50' : ''}`}
                    >
                      {title}
                    </Link>
                    {/* 외부 테스트 기간에는 대화를 수집하므로 삭제 버튼을 숨긴다. */}
                    {!IS_TEST_MODE && (
                      <button
                        type="button"
                        onClick={() => handleDelete(c)}
                        disabled={isChatBusy || deleteMutation.isPending}
                        aria-label={`${title} 대화 삭제`}
                        className="shrink-0 rounded-md px-1.5 py-1 text-xs text-mute group-hover:opacity-100 hover:bg-glass hover:text-bad focus-visible:opacity-100 disabled:opacity-40 lg:opacity-0"
                      >
                        {deleteMutation.isPending && deleteMutation.variables === c.id
                          ? '삭제 중'
                          : '삭제'}
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
            {isMember && conversationList.hasNextPage && (
              <button
                type="button"
                onClick={() => void conversationList.fetchNextPage()}
                disabled={conversationList.isFetchingNextPage}
                className="mx-2.5 my-1 text-sm font-semibold text-coral-ink disabled:opacity-40"
              >
                {conversationList.isFetchingNextPage ? '불러오고 있어요' : '더 보기'}
              </button>
            )}
          </div>
        </div>
      )}

      <div
        className={`mt-2 grid gap-2 border-t border-glass-line pt-3 ${isCompact ? 'justify-items-center' : ''}`}
      >
        {!isCompact && IS_TEST_MODE && <SurveyLink className="w-full" onClick={onNavigate} />}
        {!isCompact && <ThemeSwitcher className="justify-center" />}
        <NavLink
          to={isMember ? ROUTES.my : ROUTES.login}
          onClick={onNavigate}
          aria-label={isCompact ? (isMember ? '마이페이지' : '로그인') : undefined}
          title={isCompact ? (isMember ? '마이페이지' : '로그인') : undefined}
          className={({ isActive }) => itemClass(isActive, isCompact)}
        >
          <span className="grid size-7 flex-none place-items-center rounded-full bg-sea text-on-coral">
            <Icon name="user" size={16} />
          </span>
          {!isCompact && (
            <>
              <span className="min-w-0 truncate">
                {isMember ? (me?.nickname ?? '회원') : '로그인'}
              </span>
              {isMember && (
                <span className="ml-auto flex-none text-xs font-normal text-mute">마이페이지</span>
              )}
            </>
          )}
        </NavLink>
      </div>
    </div>
  );
}
