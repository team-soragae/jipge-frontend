import { useState, type FormEvent } from 'react';
import { PageContainer } from '@/components/layout/PageContainer';
import { Box } from '@/components/ui/Box';
import { Button } from '@/components/ui/Button';
import { Field, Select, TextInput } from '@/components/ui/Field';
import { MockNotice } from '@/components/ui/Notice';
import { PageHeader } from '@/components/ui/PageHeader';
import { AREA_BAND_OPTIONS, BUILDING_TYPE_OPTIONS } from '@/features/chat/conditions';
import { toNumber, toText } from '@/features/tools/formValues';
import { createToolRun } from '@/features/tools/toolsApi';
import { ToolRunResult } from '@/features/tools/ToolRunResult';
import { useToolRun } from '@/features/tools/useToolRun';

/** 선호 조건 5종(D-28) → Tool 입력 priorities(HousingPriority) */
const PREFERENCES = [
  { label: '통근', value: 'COMMUTE' },
  { label: '안전', value: 'SAFETY' },
  { label: '편의시설', value: 'CONVENIENCE' },
  { label: '공원', value: 'PARK' },
  { label: '비용', value: 'COST' },
] as const;
type Preference = (typeof PREFERENCES)[number]['value'];
/** 최대 통근 시간(분). Tool 입력 max_commute_minutes는 10~120이고 필수다. */
const COMMUTE_MINUTES = [30, 40, 50, 60, 90];
/** 거래 유형 → Tool 입력 rent_types(RentType: JEONSE, MONTHLY) */
const RENT_TYPES = [
  { label: '전세·월세 모두', value: 'JEONSE,MONTHLY' },
  { label: '전세만', value: 'JEONSE' },
  { label: '월세만', value: 'MONTHLY' },
];

/**
 * S10 주거유형·지역추천: 서울 법정동 상위 5곳 + 전세/월세 유리 안내(REQ-024·029)
 * + 계산 기준 표시(REQ-025) + 공공임대 공고 연결(REQ-028).
 */
export function RegionPage() {
  const [priority, setPriority] = useState<Preference[]>(['COMMUTE']);
  const run = useToolRun();

  const handleTogglePreference = (pref: Preference) =>
    setPriority((prev) => (prev.includes(pref) ? prev.filter((p) => p !== pref) : [...prev, pref]));

  /**
   * recommend_regions 실행. 입력 이름은 Tool 입력(housing_recommend_regions 4절)을 camelCase로 옮긴 것이다.
   * 주택 유형·면적·선호 조건은 enum 값으로 보낸다(BuildingType, AreaBand, HousingPriority).
   */
  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (run.isRunning) return;
    const form = new FormData(e.currentTarget);
    const input = {
      workAddress: toText(form.get('workAddress')),
      maxCommuteMinutes: toNumber(form.get('maxCommuteMinutes')),
      maxDepositKrw: toNumber(form.get('maxDepositKrw')),
      maxMonthlyRentKrw: toNumber(form.get('maxMonthlyRentKrw')),
      rentTypes: String(form.get('rentTypes') ?? '').split(','),
      buildingTypes: [String(form.get('buildingType'))],
      areaBands: [String(form.get('areaBand'))],
      priorities: priority,
    };
    void run.start(() => createToolRun('recommend_regions', input));
  };

  return (
    <PageContainer>
      <PageHeader
        title="나에게 맞는 동네와 주거유형"
        description="예산과 직장, 중요한 순서로 서울 동네를 좁혀요."
      />
      <MockNotice />
      <div className="grid grid-cols-1 items-start gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Box tone="sand">
          <form className="grid gap-3" onSubmit={handleSubmit}>
            <div className="grid grid-cols-2 gap-3 max-sm:grid-cols-1">
              <Field label="보증금 상한(원)">
                <TextInput name="maxDepositKrw" inputMode="numeric" placeholder="예: 30,000,000" />
              </Field>
              <Field label="월세 상한(원)">
                <TextInput name="maxMonthlyRentKrw" inputMode="numeric" placeholder="관리비 제외" />
              </Field>
            </div>
            <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,1fr)] gap-3">
              <Field label="직장 위치">
                <TextInput name="workAddress" placeholder="예: 강남역, 강남구 역삼동" />
              </Field>
              <Field label="최대 통근 시간">
                <Select name="maxCommuteMinutes" defaultValue="40">
                  {COMMUTE_MINUTES.map((m) => (
                    <option key={m} value={m}>
                      {m}분
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
            <div className="grid grid-cols-3 gap-3 max-sm:grid-cols-1">
              <Field label="거래 유형">
                <Select name="rentTypes">
                  {RENT_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="주택 유형">
                <Select name="buildingType">
                  {BUILDING_TYPE_OPTIONS.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="전용면적">
                <Select name="areaBand" defaultValue="A20_40">
                  {AREA_BAND_OPTIONS.map((a) => (
                    <option key={a.value} value={a.value}>
                      {a.label}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
            <fieldset className="m-0 border-0 p-0">
              <legend className="mb-1 text-[13px] font-semibold text-mute">
                중요한 순서대로 고르세요
              </legend>
              <div className="flex flex-wrap gap-1.5">
                {PREFERENCES.map(({ label, value }) => {
                  const rank = priority.indexOf(value);
                  return (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={rank >= 0}
                      onClick={() => handleTogglePreference(value)}
                      className={`min-h-9 rounded-full border px-3 text-sm ${
                        rank >= 0
                          ? 'border-coral bg-coral-soft font-bold text-coral-ink'
                          : 'border-line bg-surface'
                      }`}
                    >
                      {rank >= 0 ? `${rank + 1}. ` : ''}
                      {label}
                    </button>
                  );
                })}
              </div>
            </fieldset>
            <Button type="submit" variant="primary" disabled={run.isRunning}>
              {run.isRunning ? '추천하고 있어요' : '동네 추천받기'}
            </Button>
          </form>
        </Box>
        <div className="grid gap-4">
          <ToolRunResult {...run} idle="조건을 넣으면 추천 동네 5곳과 전세·월세 비교가 나와요" />
          <p className="m-0 text-xs text-mute">
            시세: 법정동 × 주택 유형 × 면적별 최근 2년 실거래 중앙값(관리비 미포함 시세) · 대출
            미포함 · 전환율은 한국은행 정기예금 금리와 비교
          </p>
        </div>
      </div>
    </PageContainer>
  );
}
