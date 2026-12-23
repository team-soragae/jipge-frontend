import { toNumber, toText } from '@/features/tools/formValues';
import type { BasicProfileFields } from './types';

export const INVALID_INPUT_MESSAGE = '입력 값을 확인해주세요.';

const MONEY_KEYS = ['depositMax', 'monthlyRentMax', 'maintenanceFeeMax'] as const;

/** 0 이상의 정수인지. 비어 있으면(null) 통과 */
const isWhole = (n: number | null, min = 0, max = Number.MAX_SAFE_INTEGER) =>
  n === null || (Number.isInteger(n) && n >= min && n <= max);

/**
 * 폼의 기본 정보 7개를 읽는다. 비어 있으면 null(모름)이다.
 * 숫자가 아니거나 범위를 벗어나면 invalid=true(서버 422 전에 화면에서 막는다. 서버 검증을 대신하지 않는다).
 */
export function readBasicFields(form: FormData): {
  fields: BasicProfileFields;
  isInvalid: boolean;
} {
  const number = (key: string) => {
    const raw = form.get(key);
    const value = toNumber(raw);
    // 무언가 입력했는데 숫자로 못 읽으면 잘못된 입력이다.
    const isUnreadable = typeof raw === 'string' && raw.trim() !== '' && value === null;
    return { value, isUnreadable };
  };

  const money = MONEY_KEYS.map((key) => [key, number(key)] as const);
  const birthYear = number('birthYear');
  const householdSize = number('householdSize');
  const thisYear = new Date().getFullYear();

  const isInvalid =
    money.some(([, n]) => n.isUnreadable || !isWhole(n.value)) ||
    birthYear.isUnreadable ||
    !isWhole(birthYear.value, 1900, thisYear) ||
    householdSize.isUnreadable ||
    !isWhole(householdSize.value, 1, 20);

  return {
    fields: {
      regionCode: toText(form.get('regionCode')),
      depositMax: money[0][1].value,
      monthlyRentMax: money[1][1].value,
      maintenanceFeeMax: money[2][1].value,
      birthYear: birthYear.value,
      residenceCode: toText(form.get('residenceCode')),
      householdSize: householdSize.value,
    },
    isInvalid,
  };
}

/** 입력한(값이 있는) 항목만 남긴다. 온보딩은 입력한 필드만 보낸다(화면설계서 4.3). */
export function onlyEntered(fields: BasicProfileFields): BasicProfileFields {
  return Object.fromEntries(
    Object.entries(fields).filter(([, value]) => value !== null && value !== undefined),
  ) as BasicProfileFields;
}

/** 금액 표시: 12000000 → "12,000,000원" */
export const formatKrw = (n: number | null) =>
  n === null ? null : `${n.toLocaleString('ko-KR')}원`;
