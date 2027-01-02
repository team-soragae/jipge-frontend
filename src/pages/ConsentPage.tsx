import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { errorMessage, toProblem } from '@/api/client';
import { PageContainer } from '@/components/layout/PageContainer';
import { Box } from '@/components/ui/Box';
import { Button } from '@/components/ui/Button';
import { ROUTES } from '@/constants/screens';
import { fetchTerms, submitConsents } from '@/features/auth/authApi';
import type { Terms, TermsType } from '@/features/auth/types';
import { useMe } from '@/features/auth/useMe';
import { LegalLinks } from '@/features/terms/LegalLinks';
import { IS_TEST_MODE, TEST_COPY } from '@/features/testMode/testMode';

/** 약관 유형별 문구(화면설계서 4.2). 목록에 없는 유형은 서버 type을 그대로 보여 준다. */
const TERMS_LABEL: Record<TermsType, string> = {
  SERVICE: '이용약관 동의',
  PRIVACY: '개인정보 수집·이용 동의',
  AGE_14: '만 14세 이상입니다',
  SENSITIVE: '민감정보(소득·자산) 수집·이용 동의',
};

/** 정책정의서 13절 문구 */
const REQUIRED_MESSAGE = '필수 항목에 동의해야 가입할 수 있어요.';
const UNDER_14_MESSAGE = '만 14세 이상만 가입할 수 있어요.';

const termsLabel = (terms: Terms) =>
  `[${terms.required ? '필수' : '선택'}] ${TERMS_LABEL[terms.type] ?? terms.type}`;

/**
 * S04 첫 로그인 동의(REQ-061, D-18, 화면설계서 4.2).
 * GET /api/v1/terms로 시행 중인 약관을 받아 표시하고, POST /api/v1/me/consents로 동의를 보낸다.
 * ACTIVE가 되면 온보딩(S02)으로 간다. 403 UNDER_14면 가입이 취소되고(회원 삭제) 안내 문구를 보여 준다.
 * 구글 콜백이 PENDING 회원만 이 화면으로 보내므로, PENDING이 아니면 S01로 보낸다.
 */
export function ConsentPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { me, isLoading: isMeLoading } = useMe();
  const [agreed, setAgreed] = useState<Record<number, boolean>>({});
  const [isUnder14, setIsUnder14] = useState(false);
  // 외부 테스트 대화 수집 동의. 지금은 화면에서만 받는다(서버 약관에 항목이 생기면 그 약관으로 바꾼다).
  const [isCollectAgreed, setIsCollectAgreed] = useState(false);
  const [isCollectOpen, setIsCollectOpen] = useState(false);
  const isCollectOk = !IS_TEST_MODE || isCollectAgreed;

  const termsQuery = useQuery({ queryKey: ['terms'], queryFn: fetchTerms });
  // 민감정보 동의는 여기서 받지 않고 소득·자산을 처음 저장할 때 받는다(D-18, 화면설계서 4.2).
  const terms = (termsQuery.data ?? []).filter((t) => t.type !== 'SENSITIVE');
  const requiredTerms = terms.filter((t) => t.required);
  const allAgreed = terms.length > 0 && terms.every((t) => agreed[t.id]) && isCollectOk;
  const requiredAgreed =
    requiredTerms.length > 0 && requiredTerms.every((t) => agreed[t.id]) && isCollectOk;

  const consent = useMutation({
    mutationFn: () => submitConsents(terms.map((t) => ({ termsId: t.id, agreed: !!agreed[t.id] }))),
    onSuccess: (result) => {
      // 가입 단계가 바뀌었고 세션 쿠키도 새로 발급됐다. 화면을 옮긴 뒤 내 정보를 다시 읽는다.
      if (result.memberStatus === 'ACTIVE') void navigate(ROUTES.onboarding, { replace: true });
      void queryClient.invalidateQueries({ queryKey: ['me'] });
    },
    onError: async (error) => {
      if (toProblem(error)?.code === 'UNDER_14') {
        // 회원이 삭제되고 인증 쿠키가 지워졌다. 비회원 상태로 다시 읽는다.
        setIsUnder14(true);
        await queryClient.invalidateQueries({ queryKey: ['me'] });
      }
    },
  });

  if (isUnder14) {
    return (
      <PageContainer>
        <Box className="mx-auto mt-6 max-w-[480px]">
          <h1 className="m-0 mb-3 text-3xl font-extrabold tracking-tight">가입할 수 없어요</h1>
          <p role="alert" className="mt-0 mb-5 font-semibold text-bad">
            {UNDER_14_MESSAGE}
          </p>
          <Link
            to={ROUTES.main}
            replace
            className="inline-flex min-h-10 items-center rounded-[10px] border border-line px-3.5 font-semibold hover:border-mute"
          >
            처음 화면으로
          </Link>
        </Box>
      </PageContainer>
    );
  }

  // 가입 전(PENDING) 회원만 이 화면을 쓴다. 이미 가입했거나 로그인하지 않았으면 S01로 보낸다.
  // 동의를 보낸 뒤에는 상태가 ACTIVE로 바뀌므로 이 검사를 하지 않는다(온보딩으로 가는 중).
  if (!isMeLoading && me?.status !== 'PENDING' && consent.isIdle) {
    return <Navigate to={ROUTES.main} replace />;
  }

  const handleToggleAll = (checked: boolean) => {
    setAgreed(Object.fromEntries(terms.map((t) => [t.id, checked])));
    setIsCollectAgreed(checked);
  };

  const consentError =
    consent.isError && toProblem(consent.error)?.code !== 'UNDER_14'
      ? errorMessage(consent.error)
      : null;

  return (
    <PageContainer>
      <Box className="mx-auto mt-6 max-w-[480px]">
        <h1 className="m-0 mb-1.5 text-3xl font-extrabold tracking-tight">약관 동의</h1>
        <p className="mt-0 mb-5 text-mute">필수 항목에 동의해야 가입할 수 있어요.</p>

        {termsQuery.isPending && <p className="text-sm text-mute">약관을 불러오고 있어요.</p>}

        {termsQuery.isError && (
          <div role="alert" className="mb-4 rounded-2xl bg-sand px-4 py-3 text-sm">
            <p className="m-0 mb-2 font-semibold text-bad">{errorMessage(termsQuery.error)}</p>
            <Button onClick={() => void termsQuery.refetch()}>다시 불러오기</Button>
          </div>
        )}

        {terms.length > 0 && (
          <>
            <label className="flex items-center gap-2.5 border-b border-line pb-3 font-bold">
              <input
                type="checkbox"
                className="size-5 accent-coral"
                checked={allAgreed}
                onChange={(e) => handleToggleAll(e.target.checked)}
              />
              전체 동의
            </label>
            <ul className="m-0 list-none p-0">
              {terms.map((t) => (
                <li
                  key={t.id}
                  className="flex items-center gap-2.5 border-b border-line py-3 last:border-0"
                >
                  <input
                    id={`terms-${t.id}`}
                    type="checkbox"
                    className="size-5 accent-coral"
                    checked={!!agreed[t.id]}
                    onChange={(e) => setAgreed((prev) => ({ ...prev, [t.id]: e.target.checked }))}
                  />
                  <label htmlFor={`terms-${t.id}`} className="flex-1">
                    {termsLabel(t)}
                  </label>
                  {t.contentUrl && (
                    <a
                      href={t.contentUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-mute underline"
                    >
                      보기
                    </a>
                  )}
                </li>
              ))}
              {IS_TEST_MODE && (
                <li className="border-b border-line py-3 last:border-0">
                  <div className="flex items-center gap-2.5">
                    <input
                      id="terms-test-collect"
                      type="checkbox"
                      className="size-5 accent-coral"
                      checked={isCollectAgreed}
                      onChange={(e) => setIsCollectAgreed(e.target.checked)}
                    />
                    <label htmlFor="terms-test-collect" className="flex-1">
                      {TEST_COPY.collectLabel}
                    </label>
                    <button
                      type="button"
                      className="text-sm text-mute underline"
                      aria-expanded={isCollectOpen}
                      aria-controls="terms-test-collect-detail"
                      onClick={() => setIsCollectOpen((open) => !open)}
                    >
                      {isCollectOpen ? '접기' : '보기'}
                    </button>
                  </div>
                  {isCollectOpen && (
                    <ul
                      id="terms-test-collect-detail"
                      className="m-0 mt-2 ml-7.5 grid list-disc gap-1 rounded-xl bg-sand py-2.5 pr-3 pl-7 text-[13px] text-mute"
                    >
                      {TEST_COPY.collectDetail.map((line) => (
                        <li key={line}>{line}</li>
                      ))}
                    </ul>
                  )}
                </li>
              )}
            </ul>
          </>
        )}

        <p className="text-[13px] text-mute">
          민감정보(소득·자산) 동의는 소득·자산을 처음 저장할 때 따로 받아요.
        </p>
        {consentError && (
          <p role="alert" className="mb-3 text-sm font-semibold text-bad">
            {consentError}
          </p>
        )}
        <Button
          variant="primary"
          className="w-full"
          disabled={!requiredAgreed || consent.isPending}
          onClick={() => consent.mutate()}
        >
          {consent.isPending ? '가입하고 있어요' : '동의하고 시작하기'}
        </Button>
        {terms.length > 0 && !requiredAgreed && (
          <p className="mt-2 mb-0 text-[13px] text-mute">
            {isCollectOk ? REQUIRED_MESSAGE : TEST_COPY.collectRequired}
          </p>
        )}
        <LegalLinks className="mt-5 justify-center" />
      </Box>
    </PageContainer>
  );
}
