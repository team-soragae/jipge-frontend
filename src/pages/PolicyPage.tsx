import type { FormEvent } from 'react';
import { PageContainer } from '@/components/layout/PageContainer';
import { Box } from '@/components/ui/Box';
import { Button } from '@/components/ui/Button';
import { Field, Select, TextInput } from '@/components/ui/Field';
import { MockNotice } from '@/components/ui/Notice';
import { PageHeader } from '@/components/ui/PageHeader';
import { toBool, toNumber, toText } from '@/features/tools/formValues';
import { createToolRun } from '@/features/tools/toolsApi';
import { ToolRunResult } from '@/features/tools/ToolRunResult';
import { useToolRun } from '@/features/tools/useToolRun';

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
  const run = useToolRun();

  /**
   * judge_eligibility 실행. 입력은 Tool 입력 명세 4절의 state 경로(camelCase)를 따른다.
   * 비운 값은 null(모름)로 보내고, 서버가 부분 판정한다(REQ-033).
   * 거주지는 시군구 코드(lease.sigunguCode)로 바꿀 방법이 아직 없어 보내지 않는다[확인].
   */
  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (run.isRunning) return;
    const form = new FormData(e.currentTarget);
    const input = {
      person: {
        birthDate: toText(form.get('birthDate')),
        livesWithParents: toBool(form.get('livesWithParents')),
        maritalStatus: toText(form.get('maritalStatus')),
      },
      income: { householdMonthlyKrw: toNumber(form.get('householdMonthlyKrw')) },
      asset: {
        generalKrw: toNumber(form.get('generalKrw')),
        carValueKrw: toNumber(form.get('carValueKrw')),
        ownsHome: toBool(form.get('ownsHome')),
      },
      lease: {
        depositKrw: toNumber(form.get('depositKrw')),
        monthlyRentKrw: toNumber(form.get('monthlyRentKrw')),
      },
    };
    void run.start(() => createToolRun('judge_eligibility', input));
  };

  return (
    <PageContainer>
      <PageHeader
        title="받을 수 있는 지원정책"
        description="일부만 입력해도 돼요. 빠진 정보는 정책별로 알려드려요."
      />
      <MockNotice />
      <div className="grid grid-cols-1 items-start gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Box tone="sand">
          <form className="grid gap-3" onSubmit={handleSubmit}>
            <div className="grid grid-cols-2 gap-3 max-sm:grid-cols-1">
              <Field label="생년월일">
                <TextInput name="birthDate" type="date" />
              </Field>
              <Field label="거주지">
                <TextInput placeholder="예: 서울 관악구" />
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-3 max-sm:grid-cols-1">
              <Field label="주택 소유">
                <Select name="ownsHome" defaultValue="">
                  <option value="">모름</option>
                  <option value="false">무주택</option>
                  <option value="true">유주택</option>
                </Select>
              </Field>
              <Field label="부모와 같이 사나요?">
                <Select name="livesWithParents" defaultValue="">
                  <option value="">모름</option>
                  <option value="true">예</option>
                  <option value="false">아니오</option>
                </Select>
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-3 max-sm:grid-cols-1">
              <Field label="월 소득(원)">
                <TextInput
                  name="householdMonthlyKrw"
                  inputMode="numeric"
                  placeholder="예: 2,200,000"
                />
              </Field>
              <Field label="총자산(원)">
                <TextInput name="generalKrw" inputMode="numeric" placeholder="예: 30,000,000" />
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-3 max-sm:grid-cols-1">
              <Field label="혼인 상태">
                <Select name="maritalStatus" defaultValue="">
                  <option value="">모름</option>
                  <option value="NEVER_MARRIED">미혼</option>
                  <option value="MARRIED">기혼</option>
                  <option value="PREVIOUSLY_MARRIED">이혼·사별</option>
                </Select>
              </Field>
              <Field label="자동차가액(원)">
                <TextInput name="carValueKrw" inputMode="numeric" placeholder="없으면 0" />
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-3 max-sm:grid-cols-1">
              <Field label="보증금(원)">
                <TextInput name="depositKrw" inputMode="numeric" />
              </Field>
              <Field label="월세(원)">
                <TextInput name="monthlyRentKrw" inputMode="numeric" />
              </Field>
            </div>
            <Button type="submit" variant="primary" disabled={run.isRunning}>
              {run.isRunning ? '판정하고 있어요' : '자격 판정하기'}
            </Button>
          </form>
        </Box>
        <div className="grid gap-4">
          <ToolRunResult {...run} idle="정보를 넣고 판정하면 정책별 결과가 나와요" />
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
      </div>
    </PageContainer>
  );
}
