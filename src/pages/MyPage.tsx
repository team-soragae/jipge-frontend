import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { errorMessage } from '@/api/client';
import { PageContainer } from '@/components/layout/PageContainer';
import { Box } from '@/components/ui/Box';
import { Button } from '@/components/ui/Button';
import { ConfirmBox } from '@/components/ui/ConfirmBox';
import { MockNotice } from '@/components/ui/Notice';
import { ROUTES } from '@/constants/screens';
import { deleteMe, fetchTerms, logout } from '@/features/auth/authApi';
import { LoginRequired } from '@/features/auth/LoginRequired';
import { useMe } from '@/features/auth/useMe';
import { FinancialSection } from '@/features/profile/FinancialSection';
import { PinnedCardList } from '@/features/pins/PinnedCardList';
import { PINS_QUERY_KEY } from '@/features/pins/pinsApi';
import { fetchProfile } from '@/features/profile/profileApi';
import { ProfileSection } from '@/features/profile/ProfileSection';
import { LegalLinks } from '@/features/terms/LegalLinks';
import { IS_TEST_MODE, TEST_COPY } from '@/features/testMode/testMode';

/**
 * S11 마이페이지: 주거 프로필(REQ-008), 소득·자산(민감정보, D-18), 로그아웃(REQ-004), 탈퇴(REQ-006, D-13).
 * 핀한 카드(REQ-009): 고르면 원래 대화로 이동하고, 여기서 핀을 해제할 수 있다.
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
    queryClient.removeQueries({ queryKey: PINS_QUERY_KEY });
    void navigate(ROUTES.main, { replace: true });
  };
  const signOut = useMutation({ mutationFn: logout, onSuccess: leave });
  const withdraw = useMutation({ mutationFn: deleteMe, onSuccess: leave });

  if (!isLoading && !isMember) {
    return (
      <PageContainer title="마이페이지">
        <LoginRequired feature="마이페이지" />
      </PageContainer>
    );
  }

  return (
    <PageContainer
      title={`${me?.nickname ?? ''} 님의 독립 준비`}
      actions={
        <Button onClick={() => signOut.mutate()} disabled={signOut.isPending}>
          로그아웃
        </Button>
      }
    >
      <MockNotice />
      {signOut.isError && (
        <p role="alert" className="mt-0 text-sm font-semibold text-bad">
          {errorMessage(signOut.error)}
        </p>
      )}
      <div className="grid grid-cols-1 items-start gap-5 md:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <div className="grid gap-4">
          <Box>
            <h2 className="m-0 mb-3 text-lg font-bold">핀한 카드</h2>
            {isMember && <PinnedCardList />}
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
          <div className="flex flex-wrap items-center justify-between gap-2">
            <LegalLinks />
            {!isWithdrawing && (
              <Button variant="link" className="text-bad!" onClick={() => setIsWithdrawing(true)}>
                회원 탈퇴
              </Button>
            )}
            {isWithdrawing && (
              <div className="w-full text-left">
                <ConfirmBox
                  confirmLabel="탈퇴하기"
                  isPending={withdraw.isPending}
                  onConfirm={() => withdraw.mutate()}
                  onCancel={() => setIsWithdrawing(false)}
                >
                  {IS_TEST_MODE ? (
                    <>
                      <p className="m-0 mb-1.5 font-bold text-bad">{TEST_COPY.withdrawTitle}</p>
                      <ul className="m-0 mb-2 grid list-disc gap-1 pl-5 leading-relaxed break-keep">
                        {TEST_COPY.withdrawLines.map((line) => (
                          <li key={line}>{line}</li>
                        ))}
                      </ul>
                      <p className="m-0 font-semibold">{TEST_COPY.withdrawQuestion}</p>
                    </>
                  ) : (
                    '탈퇴하면 프로필, 소득·자산, 대화, 핀한 카드, 위험분석 이력이 바로 삭제되고 복구할 수 없어요. 탈퇴할까요?'
                  )}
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
