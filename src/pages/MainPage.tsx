import { Link, useNavigate } from 'react-router';
import { ROUTES } from '@/constants/screens';
import { googleLoginUrl } from '@/features/auth/authApi';
import { saveReturnTo } from '@/features/auth/returnTo';
import { useMe } from '@/features/auth/useMe';
import { Crab } from '@/features/crab/Crab';
import { crabReaction } from '@/features/crab/crabReactions';
import { LegalLinks } from '@/features/terms/LegalLinks';
import { MEDIA, useMediaQuery } from '@/hooks/useMediaQuery';

/** 첫 화면에 들어오면 손을 흔들며 인사한다. */
const GREETING = crabReaction({ mood: 'wave', ms: 2600, say: '안녕! 집 구하는 거 도와줄게' });

/** 예시 질문. 누르면 대화창 입력칸에 채워진다(바로 보내지 않는다). short는 폰 화면용. */
const SAMPLE_ASKS = [
  {
    label: '강남역 40분 안, 월세 60 이하 동네',
    short: '강남역 40분 안 동네',
    ask: '강남역까지 40분 안, 월세 60만 원 이하인 동네 추천해 줘',
  },
  {
    label: '나 청년 월세 지원 받을 수 있어?',
    short: '청년 월세 지원 될까?',
    ask: '나 청년 월세 지원 받을 수 있어?',
  },
  {
    label: '이 집 등기부 괜찮은지 봐 줘',
    short: '등기부 봐 줘',
    ask: '이 집 등기부 괜찮은지 봐 줘',
  },
];

const PRIMARY_CLASS =
  'inline-flex min-h-12 items-center justify-center rounded-[14px] bg-coral px-5 font-bold text-on-coral shadow-[0_10px_24px_-8px_var(--color-coral)] hover:brightness-95';
const GHOST_CLASS =
  'inline-flex min-h-12 items-center justify-center rounded-[14px] border border-glass-line bg-glass px-5 font-bold text-ink backdrop-blur-md hover:bg-glass-2';
const CHIP_CLASS =
  'flex-none rounded-full border border-glass-line bg-glass px-3.5 py-2 text-[13px] whitespace-nowrap text-ink backdrop-blur-md transition hover:-translate-y-0.5 hover:bg-glass-2 lg:text-sm';

/**
 * S01 메인(디자인 시안 v10 첫 화면).
 * 넓은 화면: 왼쪽 글·버튼·예시 질문, 오른쪽 큰 소라게. 폰: 소라게 → 제목 → 예시 질문(가로 스크롤),
 * 시작 버튼은 엄지가 닿는 아래쪽에 붙여 둔다. 남는 높이는 소라게 위와 시작 버튼 위로 나눠 가운데에 오게 한다.
 */
export function MainPage() {
  const { isMember } = useMe();
  const navigate = useNavigate();
  const isWide = useMediaQuery(MEDIA.lg);
  const isTablet = useMediaQuery(MEDIA.md);

  const handleAsk = (ask: string) => {
    void navigate(ROUTES.chat, { state: { ask } });
  };

  const startButton = isMember ? (
    <Link to={ROUTES.chat} className={PRIMARY_CLASS}>
      집게와 대화 시작하기
    </Link>
  ) : (
    // OAuth는 서버 리다이렉트라 a 태그로 이동한다. 로그인하면 대화창으로 돌아온다.
    <a
      href={googleLoginUrl(ROUTES.chat)}
      onClick={() => saveReturnTo(ROUTES.chat)}
      className={PRIMARY_CLASS}
    >
      Google로 시작하기
    </a>
  );

  return (
    <div className="h-full overflow-y-auto">
      <section className="mx-auto flex min-h-full max-w-[1280px] flex-col px-[clamp(20px,5vw,80px)] lg:grid lg:grid-cols-[1.05fr_1fr] lg:items-center lg:gap-8">
        <div className="relative grid place-items-center pt-2 max-lg:mt-auto lg:order-2 lg:h-[min(560px,72vh)] lg:pt-0">
          {isWide && <div className="jg-mound" aria-hidden="true" />}
          <Crab
            size={isWide ? 400 : isTablet ? 280 : 210}
            reaction={GREETING}
            className="relative lg:mb-10"
          />
          {isWide && (
            // 서비스가 보여 주는 정보를 꾸밈으로 보여 주는 예시. 실제 결과가 아니라 화면 읽기에서 뺀다.
            <div aria-hidden="true">
              <span className="glass jg-float absolute top-[24%] left-[4%] flex items-center gap-2 rounded-2xl px-3.5 py-2.5 text-[13px] font-bold">
                <i className="size-2.5 rounded-full bg-ok" />
                등기부 위험 신호 없음
              </span>
              <span className="glass jg-float absolute top-[46%] right-[2%] flex items-center gap-2 rounded-2xl px-3.5 py-2.5 text-[13px] font-bold [animation-delay:-2.5s]">
                <i className="size-2.5 rounded-full bg-sea" />
                강남역까지 28분
              </span>
            </div>
          )}
        </div>

        <div className="text-center lg:order-1 lg:text-left">
          <span className="glass inline-block rounded-full px-3 py-1.5 text-sm font-bold text-coral-ink max-lg:hidden">
            처음 독립하는 청년을 위한 주거 AI
          </span>
          <h1 className="mt-2 mb-2.5 text-[clamp(28px,4.4vw,56px)] leading-[1.2] font-extrabold tracking-[-0.035em] lg:mt-5 lg:mb-4">
            보증금 지키는 첫 집,
            <br />
            <em className="bg-linear-to-r from-coral to-[#ffb27a] bg-clip-text text-transparent not-italic">
              집게
            </em>
            가 같이 찾아요
          </h1>
          <p className="m-0 text-[15px] leading-relaxed text-mute lg:mb-7 lg:text-lg">
            <span className="lg:hidden">
              지원정책, 동네 추천, 등기부 위험까지
              <br />
              대화 한 번으로 물어보세요.
            </span>
            <span className="max-lg:hidden">
              받을 수 있는 지원정책, 출퇴근 좋은 동네, 계약 전 등기부 위험까지
              <br />
              대화 한 번으로 물어보세요.
            </span>
          </p>
          <div className="flex gap-2.5 max-lg:hidden">
            {startButton}
            {!isMember && (
              <Link to={ROUTES.chat} className={GHOST_CLASS}>
                로그인 없이 둘러보기
              </Link>
            )}
          </div>
          <div className="mt-5 lg:mt-9">
            <small className="mb-2.5 block text-[13px] font-semibold text-mute max-lg:hidden">
              이렇게 물어보세요
            </small>
            <div className="-mx-[clamp(20px,5vw,80px)] flex gap-2 overflow-x-auto px-[clamp(20px,5vw,80px)] pb-1 [scrollbar-width:none] max-lg:[&>:first-child]:ml-auto max-lg:[&>:last-child]:mr-auto lg:mx-0 lg:flex-wrap lg:px-0">
              {SAMPLE_ASKS.map((s) => (
                <button
                  key={s.ask}
                  type="button"
                  className={CHIP_CLASS}
                  onClick={() => handleAsk(s.ask)}
                >
                  <span className="lg:hidden">{s.short}</span>
                  <span className="max-lg:hidden">{s.label}</span>
                </button>
              ))}
            </div>
          </div>
          <LegalLinks className="mt-10 max-lg:hidden" />
        </div>

        <div className="sticky bottom-0 -mx-[clamp(20px,5vw,80px)] mt-auto bg-[linear-gradient(180deg,transparent,var(--sea-3)_40%)] px-[18px] pt-8 pb-5 lg:hidden">
          <div className="mx-auto flex max-w-[480px] flex-col">
            {startButton}
            {!isMember && (
              <Link
                to={ROUTES.chat}
                className="mt-3 text-center text-[13.5px] text-mute underline underline-offset-[3px]"
              >
                로그인 없이 둘러보기
              </Link>
            )}
            <LegalLinks className="mt-3 justify-center" />
          </div>
        </div>
      </section>
    </div>
  );
}
