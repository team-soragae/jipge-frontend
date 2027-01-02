import { useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router';
import { ROUTES } from '@/constants/screens';
import { useMe } from '@/features/auth/useMe';
import { SurveyLink } from '@/features/testMode/SurveyLink';
import { TestModeGate } from '@/features/testMode/TestModeGate';
import { TestNoticePopup } from '@/features/testMode/TestNoticePopup';
import { IS_TEST_MODE } from '@/features/testMode/testMode';
import { ThemeCycleButton } from '@/features/theme/ThemeSwitcher';
import { ICON_BUTTON_CLASS, Icon } from '@/components/ui/Icon';
import { Sheet } from '@/components/ui/Sheet';
import { MEDIA, useMediaQuery } from '@/hooks/useMediaQuery';
import { ClickRipple } from './ClickRipple';
import { ScrollIndicator } from './ScrollIndicator';
import { SeaBackground } from './SeaBackground';
import { Sidebar } from './Sidebar';

/** 데스크톱 사이드바를 접었는지(브라우저에 기억) */
const COMPACT_KEY = 'jg-sidebar-compact';

const readCompact = () => {
  try {
    return localStorage.getItem(COMPACT_KEY) === '1';
  } catch {
    return false;
  }
};

/**
 * 공통 레이아웃(ChatGPT 방식): 바다 배경 + 왼쪽 사이드바 + 화면.
 * 넓은 화면(1024px 이상)은 사이드바가 왼쪽에 붙고(접으면 아이콘 칸), 좁은 화면은 위 ≡ 줄에서 서랍으로 연다.
 */
export function AppLayout() {
  const { isMember } = useMe();
  const { pathname } = useLocation();
  const isLg = useMediaQuery(MEDIA.lg);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isCompact, setIsCompact] = useState(readCompact);
  // 외부 테스트 모드의 비회원 로그인 화면은 안내 블럭이 화면을 덮는다. 메뉴도 누를 수 없게 막는다.
  const isTestLocked = IS_TEST_MODE && !isMember && pathname === ROUTES.login;
  const closeDrawer = () => setIsDrawerOpen(false);

  const handleToggleCompact = () => {
    const next = !isCompact;
    setIsCompact(next);
    try {
      localStorage.setItem(COMPACT_KEY, next ? '1' : '0');
    } catch {
      // 저장하지 못하면 다음에 펼친 채로 열릴 뿐이다.
    }
  };

  return (
    <div className="relative isolate grid h-full grid-cols-1 grid-rows-[auto_minmax(0,1fr)] lg:grid-cols-[auto_minmax(0,1fr)] lg:grid-rows-1">
      <SeaBackground />
      <ClickRipple />
      <ScrollIndicator />
      {isLg ? (
        <aside
          inert={isTestLocked}
          className="relative z-30 min-h-0 py-[clamp(8px,1.2vw,14px)] pl-[clamp(8px,1.2vw,14px)]"
        >
          <div
            className={`glass h-full overflow-hidden rounded-[22px] shadow-[0_8px_30px_-12px_rgb(60_30_10/0.18)] ${
              isCompact ? 'w-16' : 'w-[264px]'
            }`}
          >
            <Sidebar isCompact={isCompact} onToggleCompact={handleToggleCompact} />
          </div>
        </aside>
      ) : (
        <header
          inert={isTestLocked}
          className="relative z-30 px-[clamp(8px,2vw,28px)] pt-[clamp(8px,1.4vw,18px)]"
        >
          <div className="glass flex items-center gap-2 rounded-[18px] p-1.5 shadow-[0_8px_30px_-12px_rgb(60_30_10/0.18)]">
            <button
              type="button"
              className={ICON_BUTTON_CLASS}
              onClick={() => setIsDrawerOpen(true)}
              aria-expanded={isDrawerOpen}
              aria-label="메뉴 열기"
            >
              <Icon name="menu" />
            </button>
            <Link
              to={ROUTES.main}
              className="flex min-h-10 flex-none items-center px-1 text-[19px] font-extrabold tracking-tight"
              aria-label="집게 홈"
            >
              <span aria-hidden="true">집게</span>
            </Link>
            <SurveyLink className="ml-auto" />
            <ThemeCycleButton />
          </div>
        </header>
      )}
      <main className="min-h-0 overflow-hidden">
        <TestModeGate>
          <Outlet />
        </TestModeGate>
      </main>
      {!isLg && isDrawerOpen && (
        <Sheet side="left" label="메뉴" onClose={closeDrawer}>
          <Sidebar onNavigate={closeDrawer} />
        </Sheet>
      )}
      <TestNoticePopup />
    </div>
  );
}
