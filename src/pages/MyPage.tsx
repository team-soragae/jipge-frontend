import { PageContainer } from '@/components/layout/PageContainer';
import { Box } from '@/components/ui/Box';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { DevNotice } from '@/components/ui/Notice';
import { PageHeader } from '@/components/ui/PageHeader';
import { LoginRequired } from '@/features/auth/LoginRequired';
import { useMe } from '@/features/auth/useMe';

/** S11 마이페이지: 주거 프로필(REQ-008), 핀한 카드(REQ-009), 로그아웃(REQ-004), 탈퇴(REQ-006). */
export function MyPage() {
  const { me, isMember, isLoading } = useMe();

  if (!isLoading && !isMember) {
    return (
      <PageContainer>
        <LoginRequired feature="마이페이지" />
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <PageHeader
        title={`${me?.nickname ?? ''} 님의 독립 준비`}
        actions={<Button>로그아웃</Button>}
      />
      <DevNotice>서버 연결 전: 프로필·핀·로그아웃·탈퇴 API는 백엔드 연동 후 붙여요.</DevNotice>
      <div className="grid items-start gap-5 md:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <div className="grid gap-4">
          <Box>
            <h2 className="m-0 mb-3 text-lg font-bold">핀한 카드</h2>
            <EmptyState>대화에서 카드를 핀 고정하면 여기에 모여요.</EmptyState>
          </Box>
        </div>
        <div className="grid gap-4">
          <Box tone="sand">
            <h2 className="m-0 mb-1.5 text-lg font-bold">주거 프로필</h2>
            <p className="mt-0 mb-2 text-sm text-mute">
              새 대화를 시작할 때 조건으로 미리 채워져요.
            </p>
            <Button variant="link">수정하기</Button>
          </Box>
          <Box tone="sand">
            <h2 className="m-0 mb-1.5 text-lg font-bold">소득·자산</h2>
            <p className="mt-0 mb-2 text-sm text-mute">
              민감정보 동의 후 암호화해 저장해요. 언제든 삭제할 수 있어요.
            </p>
            <Button variant="link">입력하기</Button>
          </Box>
          <div className="text-right">
            <Button variant="link" className="text-mute">
              회원 탈퇴
            </Button>
          </div>
        </div>
      </div>
    </PageContainer>
  );
}
