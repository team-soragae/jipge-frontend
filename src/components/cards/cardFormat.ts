/** 카드 표시용 문구. 값은 바꾸지 않고 읽기 쉬운 글자로만 바꾼다. */

/** 145000000 → "1억 4,500만 원", 12000000 → "1,200만 원", 1500 → "1,500원". 만 원 단위로 안 나뉘면 원 단위로 쓴다. */
export function formatManwon(n: number | null | undefined): string | null {
  if (n === null || n === undefined) return null;
  if (n < 10000 || n % 10000 !== 0) return `${n.toLocaleString('ko-KR')}원`;
  const man = n / 10000;
  const eok = Math.floor(man / 10000);
  const rest = man % 10000;
  if (eok === 0) return `${rest.toLocaleString('ko-KR')}만 원`;
  return rest ? `${eok}억 ${rest.toLocaleString('ko-KR')}만 원` : `${eok}억 원`;
}

export const RENT_TYPE_LABEL: Record<string, string> = { JEONSE: '전세', MONTHLY: '월세' };

/** 강점 라벨(지역추천 명세 7절) */
export const STRENGTH_LABEL: Record<string, string> = {
  COMMUTE: '통근',
  COST: '비용',
  SAFETY: '안전',
  CONVENIENCE: '편의시설',
  PARK: '공원',
};

/** 전월세 안내 라벨(지역추천 명세 7절). NOT_COMPARABLE은 표시하지 않는다. */
export const TYPE_ADVICE_LABEL: Record<string, string> = {
  MARKET_JEONSE: '전세 유리',
  MARKET_MONTHLY: '월세 유리',
  SIMILAR: '전월세 비슷',
  ONLY_JEONSE_FITS: '전세만 예산 내',
  ONLY_MONTHLY_FITS: '월세만 예산 내',
};

/** 판정 결과(정책정의서 7절: 충족 / 미충족 / 추가 확인 필요). */
export const ELIGIBILITY_LABEL: Record<string, { text: string; tone: string }> = {
  ELIGIBLE: { text: '충족', tone: 'bg-ok/10 text-ok' },
  NEED_MORE_INFO: { text: '추가 확인 필요', tone: 'bg-warn/10 text-warn' },
  INELIGIBLE: { text: '미충족', tone: 'bg-bad/10 text-bad' },
  NOT_SUPPORTED: { text: '판정 미지원', tone: 'bg-sand text-mute' },
};

/** 신청(접수) 상태. 값은 AI 서버 ApplicationStatus(UPCOMING·OPEN·CLOSED·ALWAYS_OPEN)다. 정책 카드·공고 카드가 같이 쓴다. */
export const APPLY_STATUS_LABEL: Record<string, { text: string; tone: string }> = {
  UPCOMING: { text: '접수 예정', tone: 'bg-sea-soft text-sea' },
  OPEN: { text: '모집 중', tone: 'bg-ok/10 text-ok' },
  CLOSED: { text: '신청 마감', tone: 'bg-sand text-mute' },
  ALWAYS_OPEN: { text: '상시 모집', tone: 'bg-ok/10 text-ok' },
};

/** 신청 상태 문구. 모르는 값은 영어 코드를 보이지 않게 빼고, 한국어로 온 값은 그대로 둔다. */
export function applyStatusLabel(status?: string | null): string | null {
  if (!status) return null;
  return APPLY_STATUS_LABEL[status]?.text ?? (/^[A-Z_]+$/.test(status) ? null : status);
}

/** 조건별 결과. 모르는 값은 그대로 보여 준다. */
export const CONDITION_RESULT_LABEL: Record<string, string> = {
  PASS: '충족',
  FAIL: '미충족',
  UNKNOWN: '확인 필요',
};

/** 외부 링크는 http(s)만 연다. 서버 문자열을 그대로 href에 넣지 않기 위함이다. */
export function safeHttpUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.href : null;
  } catch {
    return null;
  }
}

/** 위험분석 등급 문구(OCR·위험분석 설계서 7.3). "안전"이라는 말은 쓰지 않는다(D-22). */
export const RISK_LEVEL_LABEL: Record<string, { text: string; tone: string }> = {
  SIGNAL: { text: '위험 신호 있음', tone: 'bg-bad/10 text-bad' },
  CHECK_NEEDED: { text: '확인 필요', tone: 'bg-warn/10 text-warn' },
  UNKNOWN: { text: '확인 불가', tone: 'bg-sand text-mute' },
  NO_SIGNAL: { text: '위험 신호 없음', tone: 'bg-ok/10 text-ok' },
};

/** 항목 결과 순서(설계서 8.1): 위험 신호 → 확인 필요 → 확인 불가 → 위험 신호 없음. */
export const RISK_LEVEL_ORDER: Record<string, number> = {
  SIGNAL: 0,
  CHECK_NEEDED: 1,
  UNKNOWN: 2,
  NO_SIGNAL: 3,
};

/** 위험분석 항목 이름(설계서 7.2, 건축물 확인 항목은 ai building_checks.py). */
export const RISK_FINDING_LABEL: Record<string, string> = {
  AUCTION: '경매개시결정',
  SEIZURE: '압류',
  PROVISIONAL_SEIZURE: '가압류',
  PROVISIONAL_REGISTRATION: '가등기',
  LEASE_REGISTRATION: '임차권등기',
  TRUST: '신탁',
  MORTGAGE: '근저당',
  JEONSE_RIGHT: '전세권',
  DEPOSIT_RATIO: '보증금 비율',
  BUILDING_USE: '건물 용도',
  ADDRESS_MATCH: '등기부 주소 일치',
};

/** 권장 확인 조치(actionKey). 문서에 문구가 없어 키의 뜻을 짧게 옮겼다[제안]. */
export const RISK_ACTION_LABEL: Record<string, string> = {
  AVOID_OR_EXPERT_CHECK: '계약을 피하거나 전문가와 꼭 확인하세요',
  CHECK_CANCELLATION_BEFORE_CONTRACT: '계약 전에 말소되는지 확인하세요',
  CHECK_OWNERSHIP_TRANSFER_RISK: '소유권이 넘어갈 위험이 있는지 확인하세요',
  CHECK_PREVIOUS_DEPOSIT_RETURN: '이전 세입자 보증금이 돌려받아졌는지 확인하세요',
  CHECK_TRUST_CONSENT: '신탁회사(수탁자) 동의서를 확인하세요',
  CHECK_MORTGAGE_BALANCE: '채권최고액 기준이라 실제 대출 잔액을 확인하세요',
  CHECK_SENIOR_JEONSE: '먼저 설정된 전세권 금액을 확인하세요',
  CHECK_DEPOSIT_RATIO: '보증금과 대출을 합친 금액이 시세에 비해 높은지 확인하세요',
  CHECK_RESIDENTIAL_USE: '주거용으로 쓸 수 있는지(전입신고 등) 확인하세요',
  CHECK_REGISTRY_ADDRESS: '계약할 집의 등기부가 맞는지 확인하세요',
  CHECK_REGISTRY_LOT: '여러 필지 건물이라 등기부 지번을 확인하세요',
};

/** 등기부만으로 확인할 수 없는 항목(설계서 8.1 ⑤, REQ-044). */
export const RISK_UNCHECKED_LABEL: Record<string, string> = {
  SENIOR_TENANT: '선순위 임차인',
  TAX_ARREARS: '국세·지방세 체납',
  ILLEGAL_BUILDING: '위반건축물',
  OWNER_IDENTITY: '집주인 본인 확인',
};

/** 등기부 구역 */
export const REGISTRY_SECTION_LABEL: Record<string, string> = { GAPGU: '갑구', EULGU: '을구' };

/** 매매 시세 기준(설계서 7.1, 9.2). */
export const SALE_PRICE_BASIS_LABEL: Record<string, string> = {
  TRADE_MEDIAN: '실거래 중앙값',
  USER_INPUT: '직접 입력',
  UNAVAILABLE: '시세 없음',
};
