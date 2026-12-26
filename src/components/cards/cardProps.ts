/**
 * 결과 카드 props 타입(schemaVersion 1).
 * 기준: jipge-ai docs/tools/*.md 7절 Card DTO와 Card Adapter(app/agent/cards.py).
 * 값은 서버가 Tool 결과에서 그대로 옮긴 것이다. 화면은 표시만 하고 계산하지 않는다(D-34, NFR-014).
 */

export type RentTypeCode = 'JEONSE' | 'MONTHLY';
export type StrengthFactor = 'COMMUTE' | 'COST' | 'SAFETY' | 'CONVENIENCE' | 'PARK';

/** 구 단위로 추정한 시세의 25~75 백분위. 동 시세면 null. */
export interface EstimateRange {
  depositP25Krw: number | null;
  depositP75Krw: number | null;
  monthlyRentP25Krw: number | null;
  monthlyRentP75Krw: number | null;
}

export interface MarketPrice {
  rentType: RentTypeCode;
  depositKrw: number | null;
  monthlyRentKrw: number | null;
  /** DONG: 동 실거래, 그 밖: 구 단위 추정 */
  priceBasis: string;
  sampleCount: number;
  estimateRange: EstimateRange | null;
}

export interface RecommendedRegion {
  rank: number;
  bjdCode: string;
  sigunguCode: string;
  sigunguName: string;
  dongName: string;
  commuteMinutes: number | null;
  marketPrices: MarketPrice[];
  typeAdvice: { recommendedType: RentTypeCode | null; reasonCode: string };
  strengthFactors: StrengthFactor[];
}

/** 결과가 없을 때 조건 완화 제안(지역추천 명세 7절). 형식은 아직 초안이라 표시에 필요한 값만 읽는다. */
export interface RelaxSuggestion {
  path?: string;
  value?: unknown;
  regionCount?: number;
  region_count?: number;
}

export interface RegionCardProps {
  regions: RecommendedRegion[];
  relaxSuggestions: RelaxSuggestion[];
  evaluationDate: string;
}

export type EligibilityStatus = 'ELIGIBLE' | 'NEED_MORE_INFO' | 'INELIGIBLE' | 'NOT_SUPPORTED';

export interface PolicyCondition {
  conditionId: string;
  /** PASS·FAIL·UNKNOWN 등. 화면은 아는 값만 라벨로 바꾸고 나머지는 그대로 둔다. */
  result: string;
  reasonCode: string;
  criterionText: string;
  safeActual: string | null;
  source: { title: string; page: number | null };
}

export interface PolicyItem {
  policyId: string;
  policyName: string;
  status: EligibilityStatus;
  conditions: PolicyCondition[];
  benefit: {
    monthlyAmountKrw: number | null;
    maxMonths: number | null;
    totalMaxKrw: number | null;
  } | null;
  costComparison: {
    beforeMonthlyKrw: number;
    afterMonthlyKrw: number;
    monthlySupportKrw: number;
  } | null;
  notices: { code: string; severity: string; message: string }[];
  apply: { url: string | null; applicationStatus: string | null; periodText: string | null };
}

export interface PolicyCardProps {
  policies: PolicyItem[];
  missingFields: { path: string; label: string; requiredBy: string[] }[];
  ruleVersion: string | null;
  evaluationDate: string;
}

/**
 * 공공임대 공고 카드. 필드 이름은 아직 정해지지 않았다(policy_search_notices 7절 [담당자 확인 필요]).
 * 명세 6절 Notice 항목(공고 ID, 정책 ID, 제목, 시군구 코드, 접수기간·상태, 이전 공고 여부, 다음 예상 시기, URL)을
 * camelCase로 옮긴 [제안] 이름이다. 확정되면 맞춘다.
 */
export interface NoticeItem {
  noticeId: string;
  policyId?: string | null;
  title: string;
  sigunguCode?: string | null;
  applyStartDate?: string | null;
  applyEndDate?: string | null;
  status?: string | null;
  isPrevious?: boolean;
  nextExpectedText?: string | null;
  url?: string | null;
}

export interface NoticeCardProps {
  notices: NoticeItem[];
}

const isObject = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && !Array.isArray(v);

/** 형식이 맞지 않으면 null을 돌려준다. 그때 화면은 fallbackText만 보여 준다. */
export function asRegionProps(props: unknown): RegionCardProps | null {
  if (!isObject(props) || !Array.isArray(props.regions)) return null;
  return {
    regions: props.regions as RecommendedRegion[],
    relaxSuggestions: Array.isArray(props.relaxSuggestions)
      ? (props.relaxSuggestions as RelaxSuggestion[])
      : [],
    evaluationDate: typeof props.evaluationDate === 'string' ? props.evaluationDate : '',
  };
}

export function asPolicyProps(props: unknown): PolicyCardProps | null {
  if (!isObject(props) || !Array.isArray(props.policies)) return null;
  return {
    policies: props.policies as PolicyItem[],
    missingFields: Array.isArray(props.missingFields)
      ? (props.missingFields as PolicyCardProps['missingFields'])
      : [],
    ruleVersion: typeof props.ruleVersion === 'string' ? props.ruleVersion : null,
    evaluationDate: typeof props.evaluationDate === 'string' ? props.evaluationDate : '',
  };
}

export function asNoticeProps(props: unknown): NoticeCardProps | null {
  if (!isObject(props) || !Array.isArray(props.notices)) return null;
  return { notices: props.notices as NoticeItem[] };
}
