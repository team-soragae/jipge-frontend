import { useState } from 'react';
import { PageContainer } from '@/components/layout/PageContainer';
import { Box } from '@/components/ui/Box';
import { Button } from '@/components/ui/Button';
import { DevNotice } from '@/components/ui/Notice';

/** 필수 동의 3개(REQ-061, D-18). 약관 본문과 termsId는 GET /api/v1/terms로 받는다. */
const REQUIRED_TERMS = [
  { type: 'SERVICE', label: '[필수] 이용약관 동의' },
  { type: 'PRIVACY', label: '[필수] 개인정보 수집·이용 동의' },
  { type: 'AGE_14', label: '[필수] 만 14세 이상입니다' },
] as const;

type TermsType = (typeof REQUIRED_TERMS)[number]['type'];

/** S04 첫 로그인 동의 */
export function ConsentPage() {
  const [agreed, setAgreed] = useState<Record<TermsType, boolean>>({
    SERVICE: false,
    PRIVACY: false,
    AGE_14: false,
  });
  const allAgreed = REQUIRED_TERMS.every((t) => agreed[t.type]);

  const handleToggleAll = (checked: boolean) =>
    setAgreed({ SERVICE: checked, PRIVACY: checked, AGE_14: checked });

  return (
    <PageContainer>
      <Box className="mx-auto mt-6 max-w-[480px]">
        <h1 className="m-0 mb-1.5 text-3xl font-extrabold tracking-tight">약관 동의</h1>
        <p className="mt-0 mb-5 text-mute">필수 항목에 동의해야 가입할 수 있어요.</p>
        <DevNotice>
          서버 연결 전: 약관 목록·동의 저장(POST /api/v1/me/consents)은 백엔드 연동 후 붙여요.
        </DevNotice>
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
          {REQUIRED_TERMS.map((term) => (
            <li
              key={term.type}
              className="flex items-center gap-2.5 border-b border-line py-3 last:border-0"
            >
              <input
                id={`terms-${term.type}`}
                type="checkbox"
                className="size-5 accent-coral"
                checked={agreed[term.type]}
                onChange={(e) => setAgreed((prev) => ({ ...prev, [term.type]: e.target.checked }))}
              />
              <label htmlFor={`terms-${term.type}`} className="flex-1">
                {term.label}
              </label>
              {term.type !== 'AGE_14' && (
                <button type="button" className="text-sm text-mute underline">
                  보기
                </button>
              )}
            </li>
          ))}
        </ul>
        <p className="text-[13px] text-mute">
          민감정보(소득·자산) 동의는 소득·자산을 처음 저장할 때 따로 받아요.
        </p>
        <Button variant="primary" className="w-full" disabled={!allAgreed}>
          동의하고 시작하기
        </Button>
      </Box>
    </PageContainer>
  );
}
