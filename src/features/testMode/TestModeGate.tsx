import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';
import { ROUTES } from '@/constants/screens';
import { useMe } from '@/features/auth/useMe';
import { IS_TEST_MODE } from './testMode';

/** 로그인하지 않아도 열 수 있는 화면: 로그인, 약관 본문, 동의(구글 콜백이 보냄) */
const OPEN_PATHS = [ROUTES.login, ROUTES.consent, ROUTES.terms];

const isOpenPath = (pathname: string) =>
  OPEN_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));

/**
 * 외부 테스트 모드에서는 구글 로그인한 회원만 쓴다.
 * 비회원은 로그인 화면(S06)으로, 동의를 마치지 않은 회원(PENDING)은 동의 화면(S04)으로 보낸다.
 * 화면 제한은 안내용이고, 실제 차단은 서버가 한다.
 */
export function TestModeGate({ children }: { children: ReactNode }) {
  const location = useLocation();
  const { me, isLoading } = useMe();

  if (!IS_TEST_MODE) return children;
  if (isLoading) return null;

  const { pathname } = location;
  if (
    me?.status === 'PENDING' &&
    pathname !== ROUTES.consent &&
    !pathname.startsWith(ROUTES.terms)
  ) {
    return <Navigate to={ROUTES.consent} replace />;
  }
  if (!me && !isOpenPath(pathname)) {
    const returnTo = pathname + location.search;
    const search = returnTo === ROUTES.main ? '' : `?returnTo=${encodeURIComponent(returnTo)}`;
    return <Navigate to={`${ROUTES.login}${search}`} replace />;
  }
  return children;
}
