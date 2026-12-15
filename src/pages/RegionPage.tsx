import { useState } from 'react';
import { PageContainer } from '@/components/layout/PageContainer';
import { Box } from '@/components/ui/Box';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Field, Select, TextInput } from '@/components/ui/Field';
import { DevNotice } from '@/components/ui/Notice';
import { PageHeader } from '@/components/ui/PageHeader';

/** 선호 조건 5종(D-28) */
const PREFERENCES = ['통근', '안전', '편의시설', '공원', '비용'] as const;
const BUILDING_TYPES = ['아파트', '연립·다세대', '오피스텔', '단독·다가구'];
const AREA_BANDS = ['20㎡ 이하', '20~40㎡', '40~60㎡', '60㎡ 초과'];
const RENT_TYPES = ['전세·월세 모두', '전세만', '월세만'];

/**
 * S10 주거유형·지역추천: 서울 법정동 상위 5곳 + 전세/월세 유리 안내(REQ-024·029)
 * + 계산 기준 표시(REQ-025) + 공공임대 공고 연결(REQ-028).
 */
export function RegionPage() {
  const [priority, setPriority] = useState<string[]>(['통근']);

  const handleTogglePreference = (pref: string) =>
    setPriority((prev) => (prev.includes(pref) ? prev.filter((p) => p !== pref) : [...prev, pref]));

  return (
    <PageContainer>
      <PageHeader
        title="나에게 맞는 동네와 주거유형"
        description="예산과 직장, 중요한 순서로 서울 동네를 좁혀요."
      />
      <DevNotice>
        서버 연결 전: 추천(POST /ai/v1/tools/recommend_regions/runs)은 AI 서버 연동 후 붙여요.
      </DevNotice>
      <div className="grid items-start gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Box tone="sand">
          <form className="grid gap-3" onSubmit={(e) => e.preventDefault()}>
            <div className="grid grid-cols-2 gap-3">
              <Field label="보증금 상한(원)">
                <TextInput inputMode="numeric" placeholder="예: 30,000,000" />
              </Field>
              <Field label="월 주거비 상한(원)">
                <TextInput inputMode="numeric" placeholder="월세+관리비" />
              </Field>
            </div>
            <Field label="직장 위치">
              <TextInput placeholder="예: 강남역" />
            </Field>
            <div className="grid grid-cols-3 gap-3 max-sm:grid-cols-1">
              <Field label="거래 유형">
                <Select>
                  {RENT_TYPES.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </Select>
              </Field>
              <Field label="주택 유형">
                <Select>
                  {BUILDING_TYPES.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </Select>
              </Field>
              <Field label="전용면적">
                <Select defaultValue="20~40㎡">
                  {AREA_BANDS.map((a) => (
                    <option key={a}>{a}</option>
                  ))}
                </Select>
              </Field>
            </div>
            <fieldset className="m-0 border-0 p-0">
              <legend className="mb-1 text-[13px] font-semibold text-mute">
                중요한 순서대로 고르세요
              </legend>
              <div className="flex flex-wrap gap-1.5">
                {PREFERENCES.map((pref) => {
                  const rank = priority.indexOf(pref);
                  return (
                    <button
                      key={pref}
                      type="button"
                      aria-pressed={rank >= 0}
                      onClick={() => handleTogglePreference(pref)}
                      className={`min-h-9 rounded-full border px-3 text-sm ${
                        rank >= 0
                          ? 'border-coral bg-coral-soft font-bold text-coral-ink'
                          : 'border-line bg-white'
                      }`}
                    >
                      {rank >= 0 ? `${rank + 1}. ` : ''}
                      {pref}
                    </button>
                  );
                })}
              </div>
            </fieldset>
            <Button type="submit" variant="primary">
              동네 추천받기
            </Button>
          </form>
        </Box>
        <div className="grid gap-4">
          <EmptyState>조건을 넣으면 추천 동네 5곳과 전세·월세 비교가 나와요</EmptyState>
          <p className="m-0 text-xs text-mute">
            시세: 법정동 × 주택 유형 × 면적별 최근 2년 실거래 중앙값(관리비 미포함 시세) · 대출
            미포함 · 전환율은 한국은행 정기예금 금리와 비교
          </p>
        </div>
      </div>
    </PageContainer>
  );
}
