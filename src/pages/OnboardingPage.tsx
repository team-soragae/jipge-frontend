import { useNavigate } from 'react-router';
import { PageContainer } from '@/components/layout/PageContainer';
import { Box } from '@/components/ui/Box';
import { Button } from '@/components/ui/Button';
import { Field, TextInput } from '@/components/ui/Field';
import { DevNotice } from '@/components/ui/Notice';
import { ROUTES } from '@/constants/screens';

/** S02 온보딩: 첫 로그인 때 프로필 기본 정보 입력. 모두 선택 입력이고 건너뛸 수 있다(REQ-005, D-11). */
export function OnboardingPage() {
  const navigate = useNavigate();
  const handleSkip = () => navigate(ROUTES.chat);

  return (
    <PageContainer>
      <Box className="mx-auto max-w-[560px]">
        <h1 className="m-0 mb-1.5 text-3xl font-extrabold tracking-tight">주거 조건 알려주기</h1>
        <p className="mt-0 mb-5 text-mute">
          모두 선택이에요. 입력하면 새 대화를 시작할 때 조건으로 미리 채워져요.
        </p>
        <DevNotice>서버 연결 전: 저장(PUT /api/v1/me/profile)은 백엔드 연동 후 붙여요.</DevNotice>
        <form className="grid gap-3" onSubmit={(e) => e.preventDefault()}>
          <Field label="희망 지역">
            <TextInput placeholder="예: 서울 마포구" />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="보증금 상한(원)">
              <TextInput inputMode="numeric" placeholder="예: 20,000,000" />
            </Field>
            <Field label="월세 상한(원)">
              <TextInput inputMode="numeric" placeholder="예: 600,000" />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="관리비 상한(원)">
              <TextInput inputMode="numeric" placeholder="예: 70,000" />
            </Field>
            <Field label="출생연도">
              <TextInput inputMode="numeric" placeholder="예: 2000" />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="현재 거주지">
              <TextInput placeholder="예: 경기 수원시" />
            </Field>
            <Field label="가구원 수">
              <TextInput inputMode="numeric" placeholder="예: 1" />
            </Field>
          </div>
          <p className="m-0 text-[13px] text-mute">
            소득·자산 같은 민감정보는 마이페이지에서 따로 동의한 뒤 입력할 수 있어요.
          </p>
          <div className="flex gap-2">
            <Button type="submit" variant="primary">
              저장하고 시작
            </Button>
            <Button onClick={handleSkip}>건너뛰기</Button>
          </div>
        </form>
      </Box>
    </PageContainer>
  );
}
