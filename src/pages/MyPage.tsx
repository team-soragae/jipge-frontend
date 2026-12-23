import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { errorMessage } from '@/api/client';
import { PageContainer } from '@/components/layout/PageContainer';
import { Box } from '@/components/ui/Box';
import { Button } from '@/components/ui/Button';
import { ConfirmBox } from '@/components/ui/ConfirmBox';
import { EmptyState } from '@/components/ui/EmptyState';
import { MockNotice } from '@/components/ui/Notice';
import { PageHeader } from '@/components/ui/PageHeader';
import { ROUTES } from '@/constants/screens';
import { deleteMe, fetchTerms, logout } from '@/features/auth/authApi';
import { LoginRequired } from '@/features/auth/LoginRequired';
import { useMe } from '@/features/auth/useMe';
import { FinancialSection } from '@/features/profile/FinancialSection';
import { fetchProfile } from '@/features/profile/profileApi';
import { ProfileSection } from '@/features/profile/ProfileSection';

/**
 * S11 마이페이지: 주거 프로필(REQ-008), 소득·자산(민감정보, D-18), 로그아웃(REQ-004), 탈퇴(REQ-006, D-13).
 * 핀한 카드 목록은 #12에서 붙인다.
 */
export function MyPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { me, isMember, isLoading } = useMe();
  const [isWithdrawing, setIsWithdrawing] = useState(false);

  const profileQuery = useQuery({
    queryKey: ['profile'],
    queryFn: fetchProfile,
    enabled: isMember,
  });
  const termsQuery = useQuery({ queryKey: ['terms'], queryFn: fetchTerms, enabled: isMember });
  const sensitiveTerms = termsQuery.data?.find((t) => t.type === 'SENSITIVE') ?? null;

  /** 로그아웃·탈퇴 뒤: 회원 데이터 캐시를 비우고 메인으로 간다(정책정의서 1절). */
  const leave = () => {
    queryClient.setQueryData(['me'], null);
    queryClient.removeQueries({ queryKey: ['profile'] });
    void navigate(ROUTES.main, { replace: true });
  };
  const signOut = useMutation({ mutationFn: logout, onSuccess: leave });
  const withdraw = useMutation({ mutationFn: deleteMe, onSuccess: leave });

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
        actions={
          <Button onClick={() => signOut.mutate()} disabled={signOut.isPending}>
            로그아웃
          </Button>
        }
      />
      <MockNotice />
      {signOut.isError && (
        <p role="alert" className="mt-0 text-sm font-semibold text-bad">
          {errorMessage(signOut.error)}
        </p>
      )}
      <div className="grid items-start gap-5 md:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <div className="grid gap-4">
          <Box>
            <h2 className="m-0 mb-3 text-lg font-bold">핀한 카드</h2>
            <EmptyState>대화에서 카드를 핀 고정하면 여기에 모여요.</EmptyState>
          </Box>
        </div>
        <div className="grid gap-4">
          {profileQuery.isPending && (
            <p className="m-0 text-sm text-mute">프로필을 불러오고 있어요.</p>
          )}
          {profileQuery.isError && (
            <div role="alert" className="rounded-2xl bg-sand px-4 py-3 text-sm">
              <p className="m-0 mb-2 font-semibold text-bad">{errorMessage(profileQuery.error)}</p>
              <Button onClick={() => void profileQuery.refetch()}>다시 불러오기</Button>
            </div>
          )}
          {profileQuery.data && (
            <>
              <ProfileSection profile={profileQuery.data} />
              <FinancialSection profile={profileQuery.data} sensitiveTerms={sensitiveTerms} />
            </>
          )}
          <div className="text-right">
            {!isWithdrawing && (
              <Button variant="link" className="text-mute" onClick={() => setIsWithdrawing(true)}>
                회원 탈퇴
              </Button>
            )}
            {isWithdrawing && (
              <div className="text-left">
                <ConfirmBox
                  confirmLabel="탈퇴하기"
                  isPending={withdraw.isPending}
                  onConfirm={() => withdraw.mutate()}
                  onCancel={() => setIsWithdrawing(false)}
                >
                  탈퇴하면 프로필, 소득·자산, 대화, 핀한 카드, 위험분석 이력이 바로 삭제되고 복구할
                  수 없어요. 탈퇴할까요?
                </ConfirmBox>
                {withdraw.isError && (
                  <p role="alert" className="mt-2 mb-0 text-sm font-semibold text-bad">
                    {errorMessage(withdraw.error)}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </PageContainer>
  );
}
