import { Link, useParams } from 'react-router';
import { PageContainer } from '@/components/layout/PageContainer';
import { Box } from '@/components/ui/Box';
import { ROUTES } from '@/constants/screens';

/** 약관 본문 경로별 제목. 서버 약관의 contentUrl(/terms/service, /terms/privacy, 민감정보 /terms/sensitive)과 맞춘다(테이블 정의서 terms). */
const TERMS_TITLE: Record<string, string> = {
  service: '이용약관',
  privacy: '개인정보 수집·이용 동의',
  sensitive: '민감정보(소득·자산) 수집·이용 동의',
};

/**
 * 약관 본문 화면. 동의 화면(S04)의 "보기" 링크가 새 탭으로 연다.
 * 본문이 아직 정해지지 않아 준비 중 안내만 보여 준다. 본문이 정해지면 여기에 채운다.
 */
export function TermsPage() {
  const { type = '' } = useParams();
  const title = TERMS_TITLE[type] ?? '약관';

  return (
    <PageContainer>
      <Box className="jg-selectable mx-auto mt-6 max-w-[640px]">
        <h1 className="m-0 mb-3 text-3xl font-extrabold tracking-tight">{title}</h1>
        <p className="mt-0 mb-5 text-mute">약관 본문을 준비하고 있어요.</p>
        <Link to={ROUTES.main} className="text-sm text-mute underline">
          처음 화면으로
        </Link>
      </Box>
    </PageContainer>
  );
}
