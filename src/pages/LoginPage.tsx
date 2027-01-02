import { Navigate, useSearchParams } from 'react-router';
import { GoogleLoginButton } from '@/features/auth/GoogleLoginButton';
import { safeReturnTo } from '@/features/auth/returnTo';
import { useMe } from '@/features/auth/useMe';
import { ROUTES } from '@/constants/screens';
import { Box } from '@/components/ui/Box';
import { PageContainer } from '@/components/layout/PageContainer';
import { MainPage } from './MainPage';
import { TestLoginOverlay } from '@/features/testMode/TestLoginOverlay';
import { IS_TEST_MODE } from '@/features/testMode/testMode';

/** 정책정의서 13절 문구 */
const OAUTH_ERROR_MESSAGE: Record<string, string> = {
  OAUTH_CANCELED: '로그인을 취소했어요.',
  OAUTH_FAILED: '로그인하지 못했어요. 잠시 후 다시 시도해주세요.',
};

/**
 * S06 로그인: 구글 로그인 버튼(REQ-002). 처음이면 자동 가입 후 동의 화면(S04)으로 간다(REQ-001).
 * 화면설계서 4.1: 버튼을 누르면 returnTo를 sessionStorage에 보관하고, 이미 로그인한 회원은 S01로 보낸다.
 * 외부 테스트 모드에서는 비회원이 모두 이 화면으로 온다. 메인 화면을 뒤에 깔고(누를 수 없음) 로그인 안내 블럭으로 덮는다.
 */
export function LoginPage() {
  const [params] = useSearchParams();
  const { isMember } = useMe();
  const error = params.get('error');
  const errorText = error ? OAUTH_ERROR_MESSAGE[error] : undefined;
  // 같은 사이트 경로만 넘긴다(/로 시작, //는 제외).
  const returnTo = safeReturnTo(params.get('returnTo')) ?? undefined;

  if (isMember) return <Navigate to={ROUTES.main} replace />;

  if (IS_TEST_MODE) {
    return (
      <>
        <div inert className="h-full">
          <MainPage />
        </div>
        <TestLoginOverlay returnTo={returnTo} errorText={errorText} />
      </>
    );
  }

  return (
    <PageContainer>
      <Box className="mx-auto mt-8 max-w-[420px]">
        <h1 className="m-0 mb-1.5 text-3xl font-extrabold tracking-tight">로그인</h1>
        <p className="mt-0 mb-5 text-mute">
          로그인하면 대화 기록, 핀한 카드, 주거 프로필이 저장되고 위험분석을 쓸 수 있어요.
        </p>
        {errorText && (
          <p
            role="alert"
            className="mb-4 rounded-lg border border-bad bg-red-50 px-3 py-2 text-sm font-semibold text-bad"
          >
            {errorText}
          </p>
        )}
        <GoogleLoginButton returnTo={returnTo} className="w-full" />
        <p className="mt-4 mb-1 text-[13px] text-mute">
          처음 로그인하면 약관에 동의한 뒤 가입이 완료돼요.
        </p>
        <p className="m-0 text-[13px] text-mute">
          로그인 없이도 대화는 할 수 있어요(비회원 질문 10회, 24시간 유지).
        </p>
      </Box>
    </PageContainer>
  );
}
