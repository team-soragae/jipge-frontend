import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { errorMessage, toProblem } from '@/api/client';
import { PageContainer } from '@/components/layout/PageContainer';
import { Box } from '@/components/ui/Box';
import { Button } from '@/components/ui/Button';
import { MockNotice } from '@/components/ui/Notice';
import { ROUTES } from '@/constants/screens';
import { updateMe } from '@/features/auth/authApi';
import { takeReturnTo } from '@/features/auth/returnTo';
import { useMe } from '@/features/auth/useMe';
import { BasicProfileInputs } from '@/features/profile/BasicProfileInputs';
import { fetchProfile, saveProfile } from '@/features/profile/profileApi';
import {
  INVALID_INPUT_MESSAGE,
  onlyEntered,
  readBasicFields,
} from '@/features/profile/profileForm';

/** 정책정의서 13절·API 명세 오류 문구 */
const VERSION_CONFLICT_MESSAGE = '프로필이 방금 바뀌었어요. 다시 불러올게요.';

/**
 * S02 온보딩: 첫 로그인 때 프로필 기본 정보 7개를 받는다. 모두 선택 입력이고 건너뛸 수 있다(REQ-005, D-11, 화면설계서 4.3).
 * - 저장하고 시작: PUT /api/v1/me/profile(입력한 필드만 + expectedVersion) → PATCH /api/v1/me { onboardingCompleted: true }
 * - 건너뛰기: PATCH /api/v1/me { onboardingCompleted: true }
 * 끝나면 로그인 전 화면(returnTo, 화면설계서 3.1)으로, 없으면 S03 새 대화로 간다.
 * 이미 온보딩을 마친 회원은 S03으로 보낸다.
 */
export function OnboardingPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { me, isLoading: isMeLoading } = useMe();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDone, setIsDone] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);

  const isActive = me?.status === 'ACTIVE';
  const profileQuery = useQuery({
    queryKey: ['profile'],
    queryFn: fetchProfile,
    enabled: isActive,
  });

  if (!isMeLoading && !isDone) {
    if (!me) return <Navigate to={ROUTES.login} replace />;
    if (me.status === 'PENDING') return <Navigate to={ROUTES.consent} replace />;
    if (me.onboardingCompleted) return <Navigate to={ROUTES.chat} replace />;
  }

  /** 온보딩 완료를 표시하고 돌아갈 화면으로 간다. */
  const finish = async () => {
    await updateMe({ onboardingCompleted: true });
    setIsDone(true);
    void navigate(takeReturnTo() ?? ROUTES.chat, { replace: true });
    void queryClient.invalidateQueries({ queryKey: ['me'] });
  };

  const run = async (task: () => Promise<void>) => {
    setIsSubmitting(true);
    setErrorText(null);
    try {
      await task();
    } catch (error) {
      if (toProblem(error)?.code === 'PROFILE_VERSION_CONFLICT') {
        // 입력값은 그대로 두고 최신 version만 다시 받는다.
        setErrorText(VERSION_CONFLICT_MESSAGE);
        void profileQuery.refetch();
      } else {
        setErrorText(errorMessage(error));
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const { fields, isInvalid } = readBasicFields(new FormData(e.currentTarget));
    if (isInvalid) {
      setErrorText(INVALID_INPUT_MESSAGE);
      return;
    }
    const entered = onlyEntered(fields);
    void run(async () => {
      // 아무것도 입력하지 않았으면 저장 없이 완료만 표시한다.
      if (Object.keys(entered).length > 0) {
        const profile = profileQuery.data ?? (await profileQuery.refetch()).data;
        if (!profile) throw profileQuery.error ?? new Error('profile');
        await saveProfile(entered, profile.version);
      }
      await finish();
    });
  };

  const handleSkip = () => void run(finish);

  return (
    <PageContainer>
      <Box className="mx-auto max-w-[560px]">
        <h1 className="m-0 mb-1.5 text-3xl font-extrabold tracking-tight">주거 조건 알려주기</h1>
        <p className="mt-0 mb-5 text-mute">
          모두 선택이에요. 입력하면 새 대화를 시작할 때 조건으로 미리 채워져요.
        </p>
        <MockNotice />
        <form className="grid gap-3" onSubmit={handleSubmit} noValidate>
          <BasicProfileInputs />
          <p className="m-0 text-[13px] text-mute">
            소득·자산 같은 민감정보는 마이페이지에서 따로 동의한 뒤 입력할 수 있어요.
          </p>
          {errorText && (
            <p role="alert" className="m-0 text-sm font-semibold text-bad">
              {errorText}
            </p>
          )}
          <div className="flex gap-2">
            <Button type="submit" variant="primary" disabled={isSubmitting}>
              {isSubmitting ? '저장하고 있어요' : '저장하고 시작'}
            </Button>
            <Button onClick={handleSkip} disabled={isSubmitting}>
              건너뛰기
            </Button>
          </div>
        </form>
      </Box>
    </PageContainer>
  );
}
