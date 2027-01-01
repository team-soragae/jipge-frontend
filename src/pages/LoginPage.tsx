import { Navigate, useSearchParams } from 'react-router';
import { googleLoginUrl } from '@/features/auth/authApi';
import { safeReturnTo, saveReturnTo } from '@/features/auth/returnTo';
import { useMe } from '@/features/auth/useMe';
import { ROUTES } from '@/constants/screens';
import { Box } from '@/components/ui/Box';
import { PageContainer } from '@/components/layout/PageContainer';
import { TestNotice } from '@/features/testMode/TestNotice';
import { IS_TEST_MODE } from '@/features/testMode/testMode';

/** 정책정의서 13절 문구 */
const OAUTH_ERROR_MESSAGE: Record<string, string> = {
  OAUTH_CANCELED: '로그인을 취소했어요.',
  OAUTH_FAILED: '로그인하지 못했어요. 잠시 후 다시 시도해주세요.',
};

/**
 * S06 로그인: 구글 로그인 버튼(REQ-002). 처음이면 자동 가입 후 동의 화면(S04)으로 간다(REQ-001).
 * 화면설계서 4.1: 버튼을 누르면 returnTo를 sessionStorage에 보관하고, 이미 로그인한 회원은 S01로 보낸다.
 */
export function LoginPage() {
  const [params] = useSearchParams();
  const { isMember } = useMe();
  const error = params.get('error');
  // 같은 사이트 경로만 넘긴다(/로 시작, //는 제외).
  const returnTo = safeReturnTo(params.get('returnTo')) ?? undefined;

  if (isMember) return <Navigate to={ROUTES.main} replace />;

  return (
    <PageContainer>
      <Box className="mx-auto mt-8 max-w-[420px]">
        <h1 className="m-0 mb-1.5 text-3xl font-extrabold tracking-tight">로그인</h1>
        <p className="mt-0 mb-5 text-mute">
          로그인하면 대화 기록, 핀한 카드, 주거 프로필이 저장되고 위험분석을 쓸 수 있어요.
        </p>
        <TestNotice />
        {error && OAUTH_ERROR_MESSAGE[error] && (
          <p
            role="alert"
            className="mb-4 rounded-lg border border-bad bg-red-50 px-3 py-2 text-sm font-semibold text-bad"
          >
            {OAUTH_ERROR_MESSAGE[error]}
          </p>
        )}
        {/* OAuth는 서버 리다이렉트라 a 태그로 이동한다. */}
        <a
          href={googleLoginUrl(returnTo)}
          onClick={() => saveReturnTo(returnTo)}
          className="flex min-h-12 w-full items-center justify-center gap-2.5 rounded-xl border border-line bg-surface font-bold hover:border-mute"
        >
          <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
            <path
              fill="#FFC107"
              d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"
            />
            <path
              fill="#FF3D00"
              d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"
            />
            <path
              fill="#4CAF50"
              d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"
            />
            <path
              fill="#1976D2"
              d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"
            />
          </svg>
          Google로 계속하기
        </a>
        <p className="mt-4 mb-1 text-[13px] text-mute">
          처음 로그인하면 약관에 동의한 뒤 가입이 완료돼요.
        </p>
        {/* 외부 테스트 기간에는 비회원 이용을 막으므로 비회원 안내를 숨긴다. */}
        {!IS_TEST_MODE && (
          <p className="m-0 text-[13px] text-mute">
            로그인 없이도 대화는 할 수 있어요(비회원 질문 10회, 24시간 유지).
          </p>
        )}
      </Box>
    </PageContainer>
  );
}
