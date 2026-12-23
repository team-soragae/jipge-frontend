/** GET /api/v1/me/profile 응답(API 명세서 v2.1 · 주거 프로필, D-11). 입력하지 않은 항목은 null이다. */
export interface Profile {
  version: number;
  regionCode: string | null;
  regionName: string | null;
  depositMax: number | null;
  monthlyRentMax: number | null;
  maintenanceFeeMax: number | null;
  birthYear: number | null;
  residenceCode: string | null;
  residenceName: string | null;
  householdSize: number | null;
  /** 월 소득(원). 민감정보 동의 후에만 저장된다 */
  income: number | null;
  /** 총자산(원). 민감정보 동의 후에만 저장된다 */
  assets: number | null;
  ownsHouse: boolean | null;
  isHouseholdHead: boolean | null;
  maritalStatus: string | null;
  carValue: number | null;
  sensitiveConsent: boolean;
}

/** PUT /api/v1/me/profile로 보낼 수 있는 항목. 이름(regionName 등)과 동의 여부는 서버가 정한다. */
export type ProfileFields = Partial<
  Omit<Profile, 'version' | 'regionName' | 'residenceName' | 'sensitiveConsent'>
>;

/** 온보딩(S02)·마이페이지 기본 정보에서 받는 7개 항목(화면설계서 4.3, 5.1절 C3) */
export type BasicProfileFields = Pick<
  ProfileFields,
  | 'regionCode'
  | 'depositMax'
  | 'monthlyRentMax'
  | 'maintenanceFeeMax'
  | 'birthYear'
  | 'residenceCode'
  | 'householdSize'
>;
