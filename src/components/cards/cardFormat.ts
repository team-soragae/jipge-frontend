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
