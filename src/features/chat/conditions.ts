import { SEOUL_DISTRICTS, seoulDistrictName } from '@/constants/seoulDistricts';
import { toNumber } from '@/features/tools/formValues';
import type { AreaBand, BuildingType, RentType, StartConditions } from './types';

interface ChipOption<T extends string> {
  label: string;
  value: T;
}

/** 새 대화 시작 카드의 거래 유형 칩. 둘 다 고를 수 있다(REQ-029). */
export const RENT_TYPE_OPTIONS: ChipOption<RentType>[] = [
  { label: '전세', value: 'JEONSE' },
  { label: '월세', value: 'MONTHLY' },
];

/** 주택 유형 칩. 여러 개 고를 수 있다. */
export const BUILDING_TYPE_OPTIONS: ChipOption<BuildingType>[] = [
  { label: '아파트', value: 'APT' },
  { label: '연립·다세대', value: 'ROW_HOUSE' },
  { label: '오피스텔', value: 'OFFICETEL' },
  { label: '단독·다가구', value: 'DETACHED' },
];

/** 전용면적 칩. 여러 구간을 고를 수 있다(상태 설계서 3.2). */
export const AREA_BAND_OPTIONS: ChipOption<AreaBand>[] = [
  { label: '20㎡ 이하', value: 'UNDER_20' },
  { label: '20~40㎡', value: 'A20_40' },
  { label: '40~60㎡', value: 'A40_60' },
  { label: '60㎡ 초과', value: 'OVER_60' },
];

/**
 * 고른 칩 → conditions 목록 값.
 * 고르지 않으면 null이다. 빈 목록 []은 보내지 않는다(상태 설계서 3.2). 순서는 칩 순서로 맞춘다.
 */
export function toEnumList<T extends string>(
  selected: readonly T[],
  options: readonly ChipOption<T>[],
): T[] | null {
  const list = options.map((o) => o.value).filter((v) => selected.includes(v));
  return list.length ? list : null;
}

/** 금액 칸 → 원 단위 정수. 비면 null, 음수·소수·숫자가 아니면 'invalid'. */
function readKrw(value: FormDataEntryValue | null): number | null | 'invalid' {
  if (typeof value === 'string' && !value.trim()) return null;
  const n = toNumber(value);
  return n !== null && Number.isInteger(n) && n >= 0 ? n : 'invalid';
}

export interface StartSelections {
  rentTypes: readonly RentType[];
  buildingTypes: readonly BuildingType[];
  areaBands: readonly AreaBand[];
}

/**
 * 새 대화 시작 카드의 입력 → onboarding conditions.
 * 금액이 잘못되면 null을 돌려준다(화면이 오류 문구를 띄운다).
 */
export function readStartConditions(
  form: FormData,
  picked: StartSelections,
): StartConditions | null {
  const deposit = readKrw(form.get('depositMaxKrw'));
  const rent = readKrw(form.get('monthlyRentMaxKrw'));
  const fee = readKrw(form.get('maintenanceFeeMaxKrw'));
  if (deposit === 'invalid' || rent === 'invalid' || fee === 'invalid') return null;

  const code = form.get('sigunguCode');
  const isSeoul = SEOUL_DISTRICTS.some((d) => d.code === code);
  return {
    region: { sigunguCodes: isSeoul ? [code as string] : null },
    budget: { depositMaxKrw: deposit, monthlyRentMaxKrw: rent, maintenanceFeeMaxKrw: fee },
    housing: {
      rentTypes: toEnumList(picked.rentTypes, RENT_TYPE_OPTIONS),
      buildingTypes: toEnumList(picked.buildingTypes, BUILDING_TYPE_OPTIONS),
      areaBands: toEnumList(picked.areaBands, AREA_BAND_OPTIONS),
    },
  };
}

const labelsOf = <T extends string>(list: T[] | null, options: readonly ChipOption<T>[]) =>
  list ? options.filter((o) => list.includes(o.value)).map((o) => o.label) : [];

const won = (label: string, n: number | null) =>
  n === null ? null : `${label} ${n.toLocaleString('ko-KR')}원 이하`;

/**
 * 제출한 조건을 내 말풍선에 보여 줄 한 줄로 만든다. 화면 표시용이고 서버로 보내지 않는다.
 * 대화를 다시 열면 서버가 저장한 내용으로 바뀐다.
 */
export function describeConditions(c: StartConditions): string {
  const parts = [
    seoulDistrictName(c.region.sigunguCodes?.[0]),
    labelsOf(c.housing.rentTypes, RENT_TYPE_OPTIONS).join('·') || null,
    won('보증금', c.budget.depositMaxKrw),
    won('월세', c.budget.monthlyRentMaxKrw),
    won('관리비', c.budget.maintenanceFeeMaxKrw),
    labelsOf(c.housing.buildingTypes, BUILDING_TYPE_OPTIONS).join('·') || null,
    labelsOf(c.housing.areaBands, AREA_BAND_OPTIONS).join('·') || null,
  ].filter(Boolean);
  return parts.length ? `이 조건으로 시작할게요: ${parts.join(' · ')}` : '조건 없이 시작할게요.';
}

/** 카드 처음 값(회원 프리필). 모르는 값·형식이 다른 값은 버린다. */
export interface StartPrefill extends StartSelections {
  sigunguCode: string;
  depositMaxKrw: number | null;
  monthlyRentMaxKrw: number | null;
  maintenanceFeeMaxKrw: number | null;
}

export const EMPTY_PREFILL: StartPrefill = {
  sigunguCode: '',
  depositMaxKrw: null,
  monthlyRentMaxKrw: null,
  maintenanceFeeMaxKrw: null,
  rentTypes: [],
  buildingTypes: [],
  areaBands: [],
};

const obj = (v: unknown): Record<string, unknown> =>
  v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {};

const krw = (v: unknown) => (typeof v === 'number' && Number.isInteger(v) && v >= 0 ? v : null);

const pick = <T extends string>(v: unknown, options: readonly ChipOption<T>[]): T[] =>
  Array.isArray(v) ? options.map((o) => o.value).filter((x) => v.includes(x)) : [];

/**
 * POST /api/v1/conversations 응답의 state → 카드 처음 값(화면설계서 4.4.2).
 * 회원이면 Spring이 프로필로 state.conditions를 채운다(상태 설계서 2절). 비어 있으면 빈 카드다.
 * 희망 지역은 카드가 하나만 고르므로 서울 구 코드 중 첫 번째만 쓴다.
 */
export function prefillFromState(state: unknown): StartPrefill {
  const conditions = obj(obj(state).conditions);
  const region = obj(conditions.region);
  const budget = obj(conditions.budget);
  const housing = obj(conditions.housing);
  const codes = Array.isArray(region.sigunguCodes) ? region.sigunguCodes : [];
  const sigunguCode =
    SEOUL_DISTRICTS.find((d) => codes.includes(d.code))?.code ?? EMPTY_PREFILL.sigunguCode;
  return {
    sigunguCode,
    depositMaxKrw: krw(budget.depositMaxKrw),
    monthlyRentMaxKrw: krw(budget.monthlyRentMaxKrw),
    maintenanceFeeMaxKrw: krw(budget.maintenanceFeeMaxKrw),
    rentTypes: pick(housing.rentTypes, RENT_TYPE_OPTIONS),
    buildingTypes: pick(housing.buildingTypes, BUILDING_TYPE_OPTIONS),
    areaBands: pick(housing.areaBands, AREA_BAND_OPTIONS),
  };
}
