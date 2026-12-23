import { Field, Select, TextInput } from '@/components/ui/Field';
import { SEOUL_DISTRICTS } from '@/constants/seoulDistricts';
import type { Profile } from './types';

/** 숫자 기본값: null이면 빈 칸 */
const numberDefault = (n: number | null | undefined) =>
  n === null || n === undefined ? '' : String(n);

function DistrictSelect({ name, defaultValue }: { name: string; defaultValue: string | null }) {
  return (
    <Select name={name} defaultValue={defaultValue ?? ''}>
      <option value="">선택 안 함</option>
      {SEOUL_DISTRICTS.map((d) => (
        <option key={d.code} value={d.code}>
          서울 {d.name}
        </option>
      ))}
    </Select>
  );
}

/**
 * 프로필 기본 정보 7개 입력칸(화면설계서 4.3). 온보딩(S02)과 마이페이지(S11)가 같이 쓴다.
 * 모두 선택 입력이다(D-11). 지역은 서비스 지역인 서울 25개 구에서 고른다(D-10).
 * 값은 form의 name으로 읽는다(readBasicFields).
 */
export function BasicProfileInputs({ defaults }: { defaults?: Profile | null }) {
  return (
    <div className="grid gap-3">
      <Field label="희망 지역">
        <DistrictSelect name="regionCode" defaultValue={defaults?.regionCode ?? null} />
      </Field>
      <div className="grid grid-cols-2 gap-3 max-sm:grid-cols-1">
        <Field label="보증금 상한(원)">
          <TextInput
            name="depositMax"
            inputMode="numeric"
            placeholder="예: 20,000,000"
            defaultValue={numberDefault(defaults?.depositMax)}
          />
        </Field>
        <Field label="월세 상한(원)">
          <TextInput
            name="monthlyRentMax"
            inputMode="numeric"
            placeholder="예: 600,000"
            defaultValue={numberDefault(defaults?.monthlyRentMax)}
          />
        </Field>
        <Field label="관리비 상한(원)">
          <TextInput
            name="maintenanceFeeMax"
            inputMode="numeric"
            placeholder="예: 70,000"
            defaultValue={numberDefault(defaults?.maintenanceFeeMax)}
          />
        </Field>
        <Field label="출생연도">
          <TextInput
            name="birthYear"
            inputMode="numeric"
            placeholder="예: 2000"
            defaultValue={numberDefault(defaults?.birthYear)}
          />
        </Field>
        <Field label="현재 거주지" hint="서울 밖이면 비워 두세요.">
          <DistrictSelect name="residenceCode" defaultValue={defaults?.residenceCode ?? null} />
        </Field>
        <Field label="가구원 수">
          <TextInput
            name="householdSize"
            inputMode="numeric"
            placeholder="예: 1"
            defaultValue={numberDefault(defaults?.householdSize)}
          />
        </Field>
      </div>
    </div>
  );
}
