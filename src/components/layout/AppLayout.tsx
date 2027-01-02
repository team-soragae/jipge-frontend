import { useEffect, useRef, useState } from 'react';
import { Outlet, useLocation } from 'react-router';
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

/** 접기·펼치기 때 안쪽 내용을 바꾸는 시점. 폭은 0.3초 동안 바뀌고, 내용은 반쯤에서 바꿔 서서히 보인다. */
const SIDEBAR_SWAP_MS = 150;

const readCompact = () => {
  try {
    return localStorage.getItem(COMPACT_KEY) === '1';
  } catch {
    return false;
  }
};

/**
 * 공통 레이아웃(ChatGPT 방식): 바다 배경 + 왼쪽 사이드바 + 화면.
 * 넓은 화면(1024px 이상)은 사이드바가 왼쪽에 붙고(접으면 아이콘 칸), 좁은 화면은 위 줄의 사이드바 아이콘으로 서랍을 연다.
 */
export function AppLayout() {
  const { isMember } = useMe();
  const { pathname } = useLocation();
  const isLg = useMediaQuery(MEDIA.lg);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isCompact, setIsCompact] = useState(readCompact);
  // 사이드바 안쪽이 그리는 모양. 폭이 바뀌는 동안 잠깐 늦게 따라가며, 그 사이에는 흐려진다.
  const [isCompactContent, setIsCompactContent] = useState(isCompact);
  const swapTimerRef = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(swapTimerRef.current), []);
  // 외부 테스트 모드의 비회원 로그인 화면은 안내 블럭이 화면을 덮는다. 메뉴도 누를 수 없게 막는다.
  const isTestLocked = IS_TEST_MODE && !isMember && pathname === ROUTES.login;
  const closeDrawer = () => setIsDrawerOpen(false);

  const handleToggleCompact = () => {
    const next = !isCompact;
    setIsCompact(next);
    window.clearTimeout(swapTimerRef.current);
    swapTimerRef.current = window.setTimeout(() => setIsCompactContent(next), SIDEBAR_SWAP_MS);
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
            className={`glass h-full overflow-hidden rounded-[22px] shadow-[0_8px_30px_-12px_rgb(60_30_10/0.18)] transition-[width] duration-300 ease-[cubic-bezier(0.2,0.9,0.2,1)] ${
              isCompact ? 'w-16' : 'w-[264px]'
            }`}
          >
            {/* 안쪽은 폭을 고정해 두고 바깥 칸이 가린다. 그래서 폭이 바뀌는 동안 글자가 줄바꿈되지 않는다. */}
            <div
              className={`h-full transition-opacity duration-150 ${isCompactContent ? 'w-16' : 'w-[264px]'} ${
                isCompact === isCompactContent ? 'opacity-100' : 'opacity-0'
              }`}
            >
              <Sidebar isCompact={isCompactContent} onToggleCompact={handleToggleCompact} />
            </div>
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
              <Icon name="sidebar" />
            </button>
            {/* 집게 홈 로고는 서랍 맨 위에 있어서 여기에는 두지 않는다. */}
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
      {!isLg && (
        <Sheet
          open={isDrawerOpen}
          side="left"
          label="메뉴"
          onClose={closeDrawer}
          hasCloseButton={false}
        >
          <Sidebar onNavigate={closeDrawer} onClose={closeDrawer} />
        </Sheet>
      )}
      <TestNoticePopup />
    </div>
  );
}
