import { Link } from 'react-router';
import { PageContainer } from '@/components/layout/PageContainer';
import { Box } from '@/components/ui/Box';
import { ROUTES } from '@/constants/screens';

const TOOLS = [
  { to: ROUTES.risk, title: '위험분석', desc: '등기부등본을 올려 계약 전 위험 신호 확인' },
  { to: ROUTES.policy, title: '지원정책', desc: '내 조건으로 청년 주거지원 자격 판정' },
  { to: ROUTES.region, title: '지역추천', desc: '예산·직장·선호 조건으로 서울 동네 추천' },
];

/** S01 메인 */
export function MainPage() {
  return (
    <PageContainer>
      <section className="mb-8 rounded-3xl bg-sand px-8 py-10">
        <p className="m-0 font-bold text-coral-ink">처음 독립하는 청년을 위한 주거 AI</p>
        <h1 className="mt-2 mb-3 text-[clamp(30px,4.5vw,44px)] font-extrabold leading-tight tracking-tight">
          집 구하기부터 계약까지,
          <br />
          집게가 옆에서 집어드려요
        </h1>
        <p className="mt-0 mb-6 text-mute">
          궁금한 걸 대화로 물어보면 지역추천, 지원정책, 위험분석 결과를 카드로 정리해드려요.
        </p>
        <Link
          to={ROUTES.chat}
          className="inline-flex min-h-12 items-center rounded-xl bg-coral px-6 text-lg font-bold text-white"
        >
          집게와 대화 시작하기
        </Link>
      </section>
      <h2 className="mb-3 text-lg font-bold">바로 쓰는 도구</h2>
      <div className="grid gap-3.5 md:grid-cols-3">
        {TOOLS.map((tool) => (
          <Link key={tool.to} to={tool.to} className="group">
            <Box className="h-full transition-colors group-hover:border-mute">
              <b className="text-lg">{tool.title}</b>
              <p className="mt-1 mb-0 text-sm text-mute">{tool.desc}</p>
            </Box>
          </Link>
        ))}
      </div>
    </PageContainer>
  );
}
