import { Link, useLocation } from 'react-router';
import { Box } from '@/components/ui/Box';
import { ROUTES } from '@/constants/screens';

/** 회원 전용 기능 안내. 로그인 후 원래 화면으로 돌아온다(NFR-002). */
export function LoginRequired({ feature }: { feature: string }) {
  const location = useLocation();
  const returnTo = location.pathname + location.search;
  return (
    <Box className="mx-auto mt-8 max-w-[420px] text-center">
      <p className="m-0 text-lg font-bold">로그인 후 이용할 수 있습니다.</p>
      <p className="mt-1.5 mb-4 text-mute">{feature}은(는) 회원만 쓸 수 있어요.</p>
      <Link
        to={`${ROUTES.login}?returnTo=${encodeURIComponent(returnTo)}`}
        className="inline-flex min-h-10 items-center rounded-[10px] bg-coral px-4 font-semibold text-on-coral"
      >
        로그인하러 가기
      </Link>
    </Box>
  );
}
