import type { RentType } from './types';

/** 새 대화 시작 카드의 거래 유형 칩. 둘 다 고를 수 있다(REQ-029). */
export const RENT_TYPE_OPTIONS: { label: string; value: RentType }[] = [
  { label: '전세', value: 'JEONSE' },
  { label: '월세', value: 'MONTHLY' },
];

/**
 * 고른 거래 유형 → conditions.housing.rentTypes.
 * 고르지 않으면 null이다. 빈 목록 []은 보내지 않는다(상태 설계서 3.2). 순서는 칩 순서로 맞춘다.
 */
export function toRentTypes(selected: readonly RentType[]): RentType[] | null {
  const rentTypes = RENT_TYPE_OPTIONS.map((o) => o.value).filter((v) => selected.includes(v));
  return rentTypes.length ? rentTypes : null;
}
