import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { ROUTES } from '@/constants/screens';
import { useMe } from '@/features/auth/useMe';
import { SurveyLink } from '@/features/testMode/SurveyLink';
import { TestModeGate } from '@/features/testMode/TestModeGate';
import { TestNoticePopup } from '@/features/testMode/TestNoticePopup';
import { IS_TEST_MODE } from '@/features/testMode/testMode';
import { ThemeSwitcher } from '@/features/theme/ThemeSwitcher';
import { ICON_BUTTON_CLASS, Icon } from '@/components/ui/Icon';
import { ClickRipple } from './ClickRipple';
import { ScrollIndicator } from './ScrollIndicator';
import { SeaBackground } from './SeaBackground';

const TOOL_LINKS = [
  { to: ROUTES.policy, label: '지원정책' },
  { to: ROUTES.region, label: '지역추천' },
  { to: ROUTES.risk, label: '위험분석' },
];

const navClass = ({ isActive }: { isActive: boolean }) =>
  `whitespace-nowrap rounded-xl px-3.5 py-2.5 font-semibold ${
    isActive ? 'bg-glass-2 text-ink' : 'text-mute hover:text-ink'
  }`;

const chatNavClass = ({ isActive }: { isActive: boolean }) =>
  `whitespace-nowrap rounded-xl px-3.5 py-2.5 font-semibold ${
    isActive ? 'bg-coral text-on-coral' : 'bg-coral-soft text-coral-ink'
  }`;

/**
 * 공통 레이아웃: 바다 배경 + 떠 있는 유리 헤더(디자인 시안 v10) + 화면.
 * 넓은 화면(1024px 이상)은 메뉴를 헤더에 펼치고, 좁은 화면은 ≡ 버튼으로 연다.
 */
export function AppLayout() {
  const { isMember } = useMe();
  const { pathname } = useLocation();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  // 외부 테스트 모드의 비회원 로그인 화면은 안내 블럭이 화면을 덮는다. 헤더도 누를 수 없게 막는다.
  const isTestLocked = IS_TEST_MODE && !isMember && pathname === ROUTES.login;
  const closeMenu = () => setIsMenuOpen(false);

  useEffect(() => {
    if (!isMenuOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsMenuOpen(false);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isMenuOpen]);

  const accountLink = (
    <Link
      to={isMember ? ROUTES.my : ROUTES.login}
      onClick={closeMenu}
      className={`inline-flex min-h-10 items-center justify-center rounded-xl px-4 font-bold whitespace-nowrap ${
        isMember
          ? 'border border-glass-line bg-glass text-ink hover:bg-glass-2'
          : 'bg-coral text-on-coral shadow-[0_10px_24px_-8px_var(--color-coral)]'
      }`}
    >
      {isMember ? '마이페이지' : '로그인'}
    </Link>
  );

  const chatLink = (
    <NavLink to={ROUTES.chat} className={chatNavClass} onClick={closeMenu}>
      집게와 대화
    </NavLink>
  );
  const toolLinks = TOOL_LINKS.map((link) => (
    <NavLink key={link.to} to={link.to} className={navClass} onClick={closeMenu}>
      {link.label}
    </NavLink>
  ));

  return (
    <div className="relative isolate grid h-full grid-cols-1 grid-rows-[auto_minmax(0,1fr)]">
      <SeaBackground />
      <ClickRipple />
      <ScrollIndicator />
      <header
        inert={isTestLocked}
        className="relative z-30 px-[clamp(8px,2vw,28px)] pt-[clamp(8px,1.4vw,18px)]"
      >
        <div className="glass flex items-center gap-3 rounded-[18px] py-1.5 pr-1.5 pl-3 shadow-[0_8px_30px_-12px_rgb(60_30_10/0.18)]">
          <Link
            to={ROUTES.main}
            onClick={closeMenu}
            className="flex min-h-10 flex-none items-center px-1 text-[19px] font-extrabold tracking-tight"
            aria-label="집게 홈"
          >
            <span aria-hidden="true">집게</span>
          </Link>
          {/* 넓은 화면: 왼쪽 로고 옆에 집게와 대화, 가운데에 도구 메뉴 */}
          <div className="flex-none max-lg:hidden">{chatLink}</div>
          <nav className="mx-auto flex items-center gap-1 max-lg:hidden" aria-label="주요 메뉴">
            {toolLinks}
          </nav>
          <div className="flex flex-none items-center gap-2 max-lg:hidden">
            <ThemeSwitcher />
            <SurveyLink />
            {accountLink}
          </div>
          <button
            type="button"
            className={`${ICON_BUTTON_CLASS} ml-auto lg:hidden`}
            onClick={() => setIsMenuOpen((open) => !open)}
            aria-expanded={isMenuOpen}
            aria-controls="mobile-menu"
            aria-label={isMenuOpen ? '메뉴 닫기' : '메뉴 열기'}
          >
            <Icon name={isMenuOpen ? 'close' : 'menu'} />
          </button>
        </div>
        {isMenuOpen && (
          <div
            id="mobile-menu"
            className="glass-strong jg-fade absolute inset-x-[clamp(8px,2vw,28px)] top-full mt-2 flex flex-col gap-1 rounded-[18px] p-3 shadow-[0_20px_40px_-12px_rgb(0_30_40/0.25)] lg:hidden"
          >
            <nav className="flex flex-col gap-1" aria-label="주요 메뉴">
              {chatLink}
              {toolLinks}
            </nav>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-glass-line pt-3">
              <ThemeSwitcher />
              <div className="flex flex-wrap gap-2">
                <SurveyLink onClick={closeMenu} />
                {accountLink}
              </div>
            </div>
          </div>
        )}
      </header>
      <main className="min-h-0 overflow-hidden">
        <TestModeGate>
          <Outlet />
        </TestModeGate>
      </main>
      <TestNoticePopup />
    </div>
  );
}
