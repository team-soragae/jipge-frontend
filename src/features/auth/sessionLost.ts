import { queryClient } from '@/api/queryClient';
import { ROUTES } from '@/constants/screens';
import { ME_PATH } from './authApi';

type Navigate = (to: string, options?: { replace?: boolean }) => unknown;

/**
 * 세션을 되살리지 못했을 때(재발급도 401) 할 일(화면설계서 5절 "회원 세션 만료").
 * - 로그인 상태를 지운다. 서버가 인증 쿠키를 지웠으므로 이후 요청은 비회원으로 나간다.
 * - 사용자가 한 일이 실패했으면 S06으로 보내고, 로그인 뒤 지금 화면으로 돌아오게 returnTo를 붙인다.
 * - 화면을 열 때 하는 로그인 확인(GET /api/v1/me)만 실패했으면 이동하지 않고 비회원 화면을 보여 준다.
 *   오래 접속하지 않은 사람이 메인 화면을 열자마자 로그인 화면으로 끌려가지 않게 하기 위함이다.
 */
export function createSessionLostHandler(navigate: Navigate) {
  return (failedUrl: string) => {
    queryClient.setQueryData(['me'], null);
    if (failedUrl === ME_PATH) return;
    const { pathname, search } = window.location;
    if (pathname === ROUTES.login) return;
    const returnTo = encodeURIComponent(pathname + search);
    void navigate(`${ROUTES.login}?returnTo=${returnTo}`);
  };
}
