import { GoogleLoginButton } from '@/features/auth/GoogleLoginButton';
import { Crab } from '@/features/crab/Crab';
import { crabReaction } from '@/features/crab/crabReactions';
import { MEDIA, useMediaQuery } from '@/hooks/useMediaQuery';

/** 들어오면 손을 흔들며 인사한다(말풍선은 폰에서도 넘치지 않게 짧게). */
const GREETING = crabReaction({ mood: 'wave', ms: 2600, say: '안녕! 반가워' });

/**
 * 외부 테스트 첫 화면: 비회원에게 화면 전체를 덮는 로그인 안내 블럭.
 * 뒤 화면과 헤더는 inert로 막는다(LoginPage, AppLayout). 이 블럭에서는 구글 로그인 버튼과 소라게만 누를 수 있다.
 */
export function TestLoginOverlay({
  returnTo,
  errorText,
}: {
  returnTo?: string;
  errorText?: string;
}) {
  const isTablet = useMediaQuery(MEDIA.md);
  return (
    <div className="fixed inset-0 z-50 flex overflow-y-auto bg-black/35 p-4 backdrop-blur-[3px]">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="test-login-title"
        className="jg-fade m-auto w-full max-w-[880px] rounded-[28px] border border-line bg-surface px-[clamp(14px,4vw,56px)] py-[clamp(26px,5vw,48px)] text-center shadow-[0_24px_60px_-16px_rgb(0_0_0/0.35)]"
      >
        {/* 누르면 인사, 2번 연속이면 간지러워하고, 3번이면 어지러워한다(Crab 안에서 처리) */}
        <Crab
          size={isTablet ? 180 : 140}
          reaction={GREETING}
          className="relative mx-auto -mt-2 mb-1"
        />
        <span className="inline-block rounded-full bg-coral-soft px-3 py-1 text-sm font-bold text-coral-ink">
          1차 사용자 테스트
        </span>
        <h1
          id="test-login-title"
          className="mt-3 mb-0 text-[clamp(28px,5vw,44px)] leading-tight font-extrabold tracking-tight break-keep"
        >
          주거 AI <span className="text-coral">집게</span>를
          <br />
          먼저 써 봐 주세요!
        </h1>

        {errorText && (
          <p
            role="alert"
            className="mx-auto mt-5 mb-0 max-w-[380px] rounded-lg border border-bad bg-red-50 px-3 py-2 text-sm font-semibold text-bad"
          >
            {errorText}
          </p>
        )}
        <GoogleLoginButton
          tone="strong"
          returnTo={returnTo}
          label="Google로 로그인하고 시작하기"
          className="mx-auto mt-6 w-full max-w-[380px]"
        />
        <p className="mt-5 mb-0 text-sm font-semibold text-bad break-keep">
          테스트 기간에는 로그인한 분만 쓸 수 있어요. 처음이면 약관에 동의한 뒤 시작해요.
        </p>

        <div className="mx-auto mt-7 max-w-[560px] border-t-2 border-sea pt-4 leading-relaxed break-keep">
          <p className="m-0 font-bold">테스트가 끝나면 설문에 꼭 참여해 주세요.</p>
          <p className="m-0 text-mute">진행이 안 되면 어디서 막혔는지 설문에 적어 주세요.</p>
        </div>
      </section>
    </div>
  );
}
