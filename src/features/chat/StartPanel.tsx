import { useState } from 'react';
import { Field, Select, TextInput } from '@/components/ui/Field';
import { Button } from '@/components/ui/Button';
import { RENT_TYPE_OPTIONS } from './conditions';
import { START_QUESTIONS } from './constants';
import type { RentType } from './types';

const BUILDING_TYPES = ['아파트', '연립·다세대', '오피스텔', '단독·다가구'];
const AREA_BANDS = ['20㎡ 이하', '20~40㎡', '40~60㎡', '60㎡ 초과'];

/**
 * 새 대화 시작 화면: 기능 소개 + 조건 입력 카드(REQ-011).
 * 입력 없이 건너뛸 수 있고, 회원은 프로필 값을 미리 채운다.
 * 거래 유형은 여러 개 고를 수 있고 기본 선택은 없다. 제출할 때 toRentTypes로 conditions.housing.rentTypes를 만든다.
 */
interface StartPanelProps {
  onAsk: (question: string) => void;
  /** 회원 프리필: state.conditions.housing.rentTypes. 처음 그릴 때만 반영한다. */
  initialRentTypes?: RentType[] | null;
}

export function StartPanel({ onAsk, initialRentTypes = null }: StartPanelProps) {
  const [rentTypes, setRentTypes] = useState<RentType[]>(initialRentTypes ?? []);

  const handleToggleRentType = (value: RentType) =>
    setRentTypes((prev) =>
      prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value],
    );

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

      <section className="mb-5 rounded-2xl border border-line p-4" aria-label="조건 입력">
        <h3 className="m-0 mb-1 text-base font-bold">조건을 알려주시면 더 정확해요</h3>
        <p className="mt-0 mb-3 text-[13px] text-mute">
          모두 선택이에요. 비워 두면 대화 중에 물어볼게요.
        </p>
        <div className="grid grid-cols-2 gap-3 max-sm:grid-cols-1">
          <Field label="희망 지역">
            <TextInput placeholder="예: 서울 마포구" />
          </Field>
          <fieldset className="col-span-2 m-0 border-0 p-0 max-sm:col-span-1">
            <legend className="mb-1 text-[13px] font-semibold text-mute">
              거래 유형 <span className="font-normal">(여러 개 선택 가능)</span>
            </legend>
            <div className="flex flex-wrap gap-1.5">
              {RENT_TYPE_OPTIONS.map(({ label, value }) => {
                const isSelected = rentTypes.includes(value);
                return (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => handleToggleRentType(value)}
                    className={`min-h-9 rounded-full border px-3 text-sm ${
                      isSelected
                        ? 'border-coral bg-coral-soft font-bold text-coral-ink'
                        : 'border-line bg-white'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </fieldset>
          <Field label="주택 유형">
            <Select defaultValue="">
              <option value="">선택 안 함</option>
              {BUILDING_TYPES.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </Select>
          </Field>
          <Field label="보증금 상한(원)">
            <TextInput inputMode="numeric" placeholder="예: 20,000,000" />
          </Field>
          <Field label="월세 상한(원)">
            <TextInput inputMode="numeric" placeholder="예: 600,000" />
          </Field>
          <Field label="관리비 상한(원)">
            <TextInput inputMode="numeric" placeholder="예: 70,000" />
          </Field>
          <Field label="전용면적">
            <Select defaultValue="20~40㎡">
              {AREA_BANDS.map((a) => (
                <option key={a}>{a}</option>
              ))}
            </Select>
          </Field>
        </div>
        <p className="mt-2 mb-3 text-[13px] text-mute">대출 미포함 기준이에요.</p>
        <Button variant="primary">이 조건으로 시작</Button>
      </section>

      <div className="grid grid-cols-2 gap-2 max-sm:grid-cols-1">
        {START_QUESTIONS.map((item) => (
          <button
            key={item.q}
            type="button"
            onClick={() => onAsk(item.q)}
            className="rounded-xl border border-line bg-white px-3.5 py-2.5 text-left font-semibold hover:border-coral hover:text-coral-ink"
          >
            {item.q}
            <small className="block font-normal text-mute">{item.hint}</small>
          </button>
        ))}
      </div>
    </div>
  );
}
