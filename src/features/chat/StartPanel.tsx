import { useState, type FormEvent } from 'react';
import { Field, Select, TextInput } from '@/components/ui/Field';
import { Button } from '@/components/ui/Button';
import { SEOUL_DISTRICTS } from '@/constants/seoulDistricts';
import {
  AREA_BAND_OPTIONS,
  BUILDING_TYPE_OPTIONS,
  EMPTY_PREFILL,
  RENT_TYPE_OPTIONS,
  readStartConditions,
  type StartPrefill,
} from './conditions';
import { START_QUESTIONS } from './constants';
import type { StartConditions } from './types';

const INVALID_AMOUNT_MESSAGE = '금액은 0 이상의 숫자로 넣어주세요.';

interface ChipGroupProps<T extends string> {
  legend: string;
  options: readonly { label: string; value: T }[];
  selected: readonly T[];
  onToggle: (value: T) => void;
}

/** 여러 개 고를 수 있는 칩 묶음. 기본 선택은 없다. */
function ChipGroup<T extends string>({ legend, options, selected, onToggle }: ChipGroupProps<T>) {
  return (
    <fieldset className="col-span-2 m-0 border-0 p-0 max-sm:col-span-1">
      <legend className="mb-1 text-[13px] font-semibold text-mute">
        {legend} <span className="font-normal">(여러 개 선택 가능)</span>
      </legend>
      <div className="flex flex-wrap gap-1.5">
        {options.map(({ label, value }) => {
          const isSelected = selected.includes(value);
          return (
            <button
              key={value}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onToggle(value)}
              className={`min-h-9 rounded-full border px-3 text-sm ${
                isSelected
                  ? 'border-coral bg-coral-soft font-bold text-coral-ink'
                  : 'border-line bg-surface'
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

const toggle =
  <T,>(value: T) =>
  (prev: T[]) =>
    prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value];

const amountText = (n: number | null) => (n === null ? '' : n.toLocaleString('ko-KR'));

interface StartPanelProps {
  onAsk: (question: string) => void;
  /** "이 조건으로 시작": onboarding 턴으로 보낸다(화면설계서 4.4.2). */
  onStart: (conditions: StartConditions) => void;
  /** 회원 프리필(POST /api/v1/conversations 응답 state.conditions). 처음 그릴 때만 반영한다. */
  prefill?: StartPrefill;
  isBusy?: boolean;
}

/**
 * 새 대화 시작 화면: 기능 소개 + 조건 입력 카드(REQ-011).
 * 모든 항목은 선택이다. 고르지 않은 값은 null로 보낸다. 건너뛰면 카드를 접고 입력창만 남긴다.
 */
export function StartPanel({ onAsk, onStart, prefill = EMPTY_PREFILL, isBusy }: StartPanelProps) {
  const [rentTypes, setRentTypes] = useState([...prefill.rentTypes]);
  const [buildingTypes, setBuildingTypes] = useState([...prefill.buildingTypes]);
  const [areaBands, setAreaBands] = useState([...prefill.areaBands]);
  const [isSkipped, setIsSkipped] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isBusy) return;
    const conditions = readStartConditions(new FormData(e.currentTarget), {
      rentTypes,
      buildingTypes,
      areaBands,
    });
    if (!conditions) {
      setFormError(INVALID_AMOUNT_MESSAGE);
      return;
    }
    setFormError(null);
    onStart(conditions);
  };

  return (
    <div className="mx-auto max-w-[720px]">
      <div className="mb-5 rounded-2xl bg-sand px-4 py-3">
        <p className="m-0 mb-1.5">
          안녕하세요, 집게예요. 처음 독립하는 분이 <b>집 구하기부터 계약까지</b> 헤매지 않게 옆에서
          집어드려요.
        </p>
        <p className="m-0 text-sm text-mute">
          지역추천 · 전세/월세 비교 · 지원정책 판정 · 등기부 위험분석을 대화로 도와드려요.
        </p>
      </div>

      {!isSkipped && (
        <form
          onSubmit={handleSubmit}
          className="mb-5 rounded-2xl border border-line p-4"
          aria-label="조건 입력"
        >
          <h3 className="m-0 mb-1 text-base font-bold">조건을 알려주시면 더 정확해요</h3>
          <p className="mt-0 mb-3 text-[13px] text-mute">
            모두 선택이에요. 비워 두면 대화 중에 물어볼게요.
          </p>
          <div className="grid grid-cols-2 gap-3 max-sm:grid-cols-1">
            <Field label="희망 지역">
              <Select name="sigunguCode" defaultValue={prefill.sigunguCode}>
                <option value="">선택 안 함</option>
                {SEOUL_DISTRICTS.map((d) => (
                  <option key={d.code} value={d.code}>
                    서울 {d.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="보증금 상한(원)">
              <TextInput
                name="depositMaxKrw"
                inputMode="numeric"
                placeholder="예: 20,000,000"
                defaultValue={amountText(prefill.depositMaxKrw)}
              />
            </Field>
            <Field label="월세 상한(원)">
              <TextInput
                name="monthlyRentMaxKrw"
                inputMode="numeric"
                placeholder="예: 600,000"
                defaultValue={amountText(prefill.monthlyRentMaxKrw)}
              />
            </Field>
            <Field label="관리비 상한(원)">
              <TextInput
                name="maintenanceFeeMaxKrw"
                inputMode="numeric"
                placeholder="예: 70,000"
                defaultValue={amountText(prefill.maintenanceFeeMaxKrw)}
              />
            </Field>
            <ChipGroup
              legend="거래 유형"
              options={RENT_TYPE_OPTIONS}
              selected={rentTypes}
              onToggle={(v) => setRentTypes(toggle(v))}
            />
            <ChipGroup
              legend="주택 유형"
              options={BUILDING_TYPE_OPTIONS}
              selected={buildingTypes}
              onToggle={(v) => setBuildingTypes(toggle(v))}
            />
            <ChipGroup
              legend="전용면적"
              options={AREA_BAND_OPTIONS}
              selected={areaBands}
              onToggle={(v) => setAreaBands(toggle(v))}
            />
          </div>
          <p className="mt-2 mb-3 text-[13px] text-mute">대출 미포함 기준이에요.</p>
          {formError && (
            <p role="alert" className="mt-0 mb-3 text-sm font-semibold text-bad">
              {formError}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button type="submit" variant="primary" disabled={isBusy}>
              이 조건으로 시작
            </Button>
            <Button type="button" onClick={() => setIsSkipped(true)} disabled={isBusy}>
              건너뛰기
            </Button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-2 gap-2 max-sm:grid-cols-1">
        {START_QUESTIONS.map((item) => (
          <button
            key={item.q}
            type="button"
            disabled={isBusy}
            onClick={() => onAsk(item.q)}
            className="rounded-xl border border-line bg-surface px-3.5 py-2.5 text-left font-semibold hover:border-coral hover:text-coral-ink disabled:opacity-60"
          >
            {item.q}
            <small className="block font-normal text-mute">{item.hint}</small>
          </button>
        ))}
      </div>
    </div>
  );
}
