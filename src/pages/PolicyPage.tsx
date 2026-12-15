import { PageContainer } from '@/components/layout/PageContainer';
import { Box } from '@/components/ui/Box';
import { Button } from '@/components/ui/Button';
import { Field, Select, TextInput } from '@/components/ui/Field';
import { DevNotice } from '@/components/ui/Notice';
import { PageHeader } from '@/components/ui/PageHeader';

/** P0 대상 정책(D-30) */
const P0_POLICIES = [
  '국토부 청년월세 지원',
  '서울시 청년월세지원',
  'SH 청년 매입임대',
  '청년안심주택',
];

/**
 * S09 지원정책: 판정 정보 입력(REQ-033) → 충족/미충족/추가 확인 필요 판정 + 공고 근거(REQ-034·035)
 * → What-if 재판정(REQ-037) → 지원 전후 월 주거비(REQ-038).
 * 판정은 서버 규칙 엔진(judge_eligibility) 결과를 그대로 보여 준다.
 */
export function PolicyPage() {
  return (
    <PageContainer>
      <PageHeader
        title="받을 수 있는 지원정책"
        description="일부만 입력해도 돼요. 빠진 정보는 정책별로 알려드려요."
      />
      <DevNotice>
        서버 연결 전: 판정(POST /ai/v1/tools/judge_eligibility/runs)은 AI 서버 연동 후 붙여요.
      </DevNotice>
      <div className="grid items-start gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Box tone="sand">
          <form className="grid gap-3" onSubmit={(e) => e.preventDefault()}>
            <div className="grid grid-cols-2 gap-3">
              <Field label="출생연도">
                <TextInput inputMode="numeric" placeholder="예: 2000" />
              </Field>
              <Field label="거주지">
                <TextInput placeholder="예: 서울 관악구" />
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="주택 소유">
                <Select defaultValue="">
                  <option value="">모름</option>
                  <option value="false">무주택</option>
                  <option value="true">유주택</option>
                </Select>
              </Field>
              <Field label="부모와 따로 사나요?">
                <Select defaultValue="">
                  <option value="">모름</option>
                  <option value="true">예</option>
                  <option value="false">아니오</option>
                </Select>
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="월 소득(원)">
                <TextInput inputMode="numeric" placeholder="예: 2,200,000" />
              </Field>
              <Field label="총자산(원)">
                <TextInput inputMode="numeric" placeholder="예: 30,000,000" />
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="혼인 상태">
                <Select defaultValue="">
                  <option value="">모름</option>
                  <option value="SINGLE">미혼</option>
                  <option value="MARRIED">기혼</option>
                </Select>
              </Field>
              <Field label="자동차가액(원)">
                <TextInput inputMode="numeric" placeholder="없으면 0" />
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="보증금(원)">
                <TextInput inputMode="numeric" />
              </Field>
              <Field label="월세(원)">
                <TextInput inputMode="numeric" />
              </Field>
            </div>
            <Button type="submit" variant="primary">
              자격 판정하기
            </Button>
          </form>
        </Box>
        <Box>
          <h2 className="m-0 mb-1 text-[15px] font-bold text-mute">판정 대상 정책</h2>
          <ul className="m-0 list-none p-0">
            {P0_POLICIES.map((name) => (
              <li
                key={name}
                className="flex items-center justify-between border-t border-line py-3 first:border-0"
              >
                <b>{name}</b>
                <span className="rounded-full bg-sand px-2 py-0.5 text-xs font-bold text-mute">
                  판정 전
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-3 mb-0 text-xs text-mute">
            판정 결과는 실제 수급 확정이 아니에요. 공고 기준 버전과 근거(공고명·페이지)를 함께
            보여드려요. 법률·금융 전문 판단이 아니에요.
          </p>
        </Box>
      </div>
    </PageContainer>
  );
}
