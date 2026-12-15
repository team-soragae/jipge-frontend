import { Link, NavLink, Outlet } from 'react-router';
import { ROUTES } from '@/constants/screens';
import { useMe } from '@/features/auth/useMe';
import { LogoMark } from './Logo';

const TOOL_LINKS = [
  { to: ROUTES.risk, label: '위험분석' },
  { to: ROUTES.policy, label: '지원정책' },
  { to: ROUTES.region, label: '지역추천' },
];

const navClass = ({ isActive }: { isActive: boolean }) =>
  `flex-none whitespace-nowrap rounded-[10px] px-3 py-2.5 font-semibold ${
    isActive ? 'bg-sand text-ink' : 'text-mute hover:bg-sand'
  }`;

const chatNavClass = ({ isActive }: { isActive: boolean }) =>
  `flex-none whitespace-nowrap rounded-[10px] px-3 py-2.5 font-semibold ${
    isActive ? 'bg-coral text-white' : 'bg-coral-soft text-coral-ink'
  }`;

/** 공통 레이아웃: 헤더(로고·탭·계정) + 화면. 데스크톱 우선(NFR-010). */
export function AppLayout() {
  const { isMember } = useMe();

  return (
    <div className="grid h-full grid-rows-[auto_minmax(0,1fr)]">
      <header className="flex items-center gap-3.5 border-b border-line px-[max(2vw,16px)] py-2">
        <Link
          to={ROUTES.main}
          className="flex items-center gap-2 p-1 text-xl font-extrabold tracking-tight"
          aria-label="집게 홈"
        >
          <LogoMark />
          <span className="max-md:hidden">집게</span>
        </Link>
        <nav className="flex flex-1 items-center gap-0.5 overflow-x-auto" aria-label="주요 메뉴">
          <NavLink to={ROUTES.chat} className={chatNavClass}>
            집게와 대화
          </NavLink>
          <span className="mx-1 ml-3.5 flex-none border-l border-line pl-3.5 text-xs text-mute max-md:hidden">
            도구
          </span>
          {TOOL_LINKS.map((link) => (
            <NavLink key={link.to} to={link.to} className={navClass}>
              {link.label}
            </NavLink>
          ))}
        </nav>
        <Link
          to={isMember ? ROUTES.my : ROUTES.login}
          className="inline-flex min-h-10 items-center rounded-[10px] border border-line px-3.5 font-semibold whitespace-nowrap hover:border-mute"
        >
          {isMember ? '마이페이지' : '로그인'}
        </Link>
      </header>
      <main className="min-h-0 overflow-hidden">
        <Outlet />
      </main>
    </div>
  );
}
