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

/**
 * 통근 기준(지역추천 명세 6절 `work_location`). 사용자가 말한 원문이 아니라 찾은 역·동 이름표다.
 * Card Adapter에 아직 없어서 없어도 되는 값으로 둔다[제안: workLocation].
 */
export interface WorkLocation {
  kind: 'STATION' | 'DONG' | string;
  label: string;
}

export interface RegionCardProps {
  regions: RecommendedRegion[];
  relaxSuggestions: RelaxSuggestion[];
  evaluationDate: string;
  workLocation: WorkLocation | null;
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

/** What-if에서 바꾼 조건 한 줄. 예: { path: 'conditions.lease.monthlyRentKrw', label: '월세', valueText: '45만 원' } */
export interface WhatIfAssumption {
  path: string;
  label: string;
  valueText: string;
}

/**
 * What-if 재판정 결과(REQ-037). PolicyResultCard props에 바꾼 조건 목록을 더한 형식이다
 * [제안: 용현, ai#55에서 이 형식으로 만든다]. 실제 조건 카드를 대신하지 않는다(상태 설계서).
 */
export interface WhatIfCardProps extends PolicyCardProps {
  assumptions: WhatIfAssumption[];
}

/** 정책 하나의 지원 전후 월 주거비(정책 판정 명세 6.3 HousingCostComparison). 금액은 원. */
export interface HousingCostComparisonItem {
  policyId: string;
  policyName: string;
  beforeMonthlyKrw: number;
  afterMonthlyKrw: number;
  monthlySupportKrw: number;
  supportMonths: number | null;
}

/** 지원 전후 주거비 비교(REQ-038, 탭 전용) [제안: 용현]. 늘 예상값이라 isEstimate는 두지 않는다. */
export interface HousingCostCardProps {
  comparisons: HousingCostComparisonItem[];
  missingFields: PolicyCardProps['missingFields'];
  evaluationDate: string;
}

/** 위험분석 항목 결과(OCR·위험분석 설계서 7.3). 전체 등급(RiskLevel)은 UNKNOWN을 뺀 3개다. */
export type FindingLevel = 'SIGNAL' | 'CHECK_NEEDED' | 'UNKNOWN' | 'NO_SIGNAL';

export interface RiskEvidence {
  /** GAPGU 갑구, EULGU 을구 */
  section: string;
  rankNo: string | null;
  registeredAt: string | null;
  /** 마스킹된 권리자. 그대로 보여 준다. */
  holderMasked: string | null;
}

export interface RiskFinding {
  code: string;
  level: FindingLevel | string;
  reasonCode: string;
  evidence: RiskEvidence[];
  /** 보증금 비율 등 항목별 숫자(카드에서 이미 camelCase). 화면은 아는 키만 읽는다. */
  values?: Record<string, number | null> | null;
  actionKey?: string | null;
}

/**
 * 위험분석 보고서 요약(REQ-043·044·046). props는 jipge-ai app/domains/contract/risk/report_card.py(ai#132),
 * 설계서 9.2절. 주소는 카드용으로 가린 값(addressMasked)만 온다.
 */
export interface RiskReportCardProps {
  overallLevel: string;
  counts: { signal: number; checkNeeded: number; unknown: number };
  addressMasked: string;
  depositKrw: number | null;
  issuedDate: string | null;
  issuedDateWarning: boolean;
  salePrice: { amountKrw: number | null; basis: string } | null;
  findings: RiskFinding[];
  uncheckedItems: string[];
  notices: { code: string; text: string }[];
  analyzedAt: string | null;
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
    workLocation:
      isObject(props.workLocation) && typeof props.workLocation.label === 'string'
        ? (props.workLocation as unknown as WorkLocation)
        : null,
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

export function asWhatIfProps(props: unknown): WhatIfCardProps | null {
  const base = asPolicyProps(props);
  if (!base || !isObject(props)) return null;
  return {
    ...base,
    assumptions: Array.isArray(props.assumptions) ? (props.assumptions as WhatIfAssumption[]) : [],
  };
}

export function asHousingCostProps(props: unknown): HousingCostCardProps | null {
  if (!isObject(props) || !Array.isArray(props.comparisons)) return null;
  return {
    comparisons: props.comparisons as HousingCostComparisonItem[],
    missingFields: Array.isArray(props.missingFields)
      ? (props.missingFields as PolicyCardProps['missingFields'])
      : [],
    evaluationDate: typeof props.evaluationDate === 'string' ? props.evaluationDate : '',
  };
}

export function asRiskReportProps(props: unknown): RiskReportCardProps | null {
  if (!isObject(props) || !isObject(props.counts) || !Array.isArray(props.findings)) return null;
  const str = (v: unknown) => (typeof v === 'string' ? v : null);
  return {
    overallLevel: str(props.overallLevel) ?? '',
    counts: props.counts as RiskReportCardProps['counts'],
    addressMasked: str(props.addressMasked) ?? '',
    depositKrw: typeof props.depositKrw === 'number' ? props.depositKrw : null,
    issuedDate: str(props.issuedDate),
    issuedDateWarning: props.issuedDateWarning === true,
    salePrice: isObject(props.salePrice)
      ? (props.salePrice as RiskReportCardProps['salePrice'])
      : null,
    findings: props.findings as RiskFinding[],
    uncheckedItems: Array.isArray(props.uncheckedItems)
      ? props.uncheckedItems.filter((v): v is string => typeof v === 'string')
      : [],
    notices: Array.isArray(props.notices) ? (props.notices as RiskReportCardProps['notices']) : [],
    analyzedAt: str(props.analyzedAt),
  };
}
