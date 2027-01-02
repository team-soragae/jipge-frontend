import type { RiskEvidence, RiskFinding, RiskReportCardProps } from '@/components/cards/cardProps';

/**
 * 위험분석 결과 원본(GET /api/v1/results/{id}의 output)을 RiskReportCard props로 바꾼다.
 *
 * ai#147부터 analysis_results.output은 카드 props가 아니라 보고서 ToolResult다({ data: { snake_case } }).
 * 채팅은 ai가 만든 카드를 받지만, 위험분석 탭(S08)과 이력 다시 보기는 결과 원본만 받으므로 여기서 카드로 바꾼다.
 * 규칙은 jipge-ai app/domains/contract/risk/report_card.py(build_risk_report_card)와 같다.
 * - 카드에 넣는 필드는 하나씩 적는다(허용 목록). 주소 원문, 동·호 원문, 요약 문장은 카드로 가지 않는다.
 * - 수치와 판정은 원본 값을 그대로 옮긴다(NFR-014).
 * - 주소는 카드용으로 호수만 가린다(masking.py mask_address_for_card, 설계서 11.2절).
 */

/** 카드에서 호수 대신 보여 주는 값(masking.py HIDDEN_HO) */
export const HIDDEN_HO = '****호';

/**
 * 주소 문장 안의 호수(masking.py _HO_IN_ADDRESS와 같은 규칙).
 * 예: 1203호, 제1203호, 지하101호, B101호, 나호, 101동1203호. "3호관"처럼 뒤에 글자가 오면 호수가 아니다.
 */
const HO_IN_ADDRESS =
  /(?:(?<![0-9A-Za-z가-힣])|(?<=[동층]))(?:제\s*)?(?:(?:지하|[Bb])?\s*[0-9]+(?:-[0-9]+)?|[가나다라마바사아자차카타파하])\s*호(?![0-9A-Za-z가-힣])/g;

/** 카드·이력 목록용 주소. 주소와 동은 남기고 호수는 가린다. */
export function maskAddressForCard(
  address: string | null | undefined,
  dong: string | null | undefined,
  ho: string | null | undefined,
): string {
  const addressText = (address ?? '').trim().replace(HO_IN_ADDRESS, HIDDEN_HO);
  const unit: string[] = [];
  const dongText = (dong ?? '').trim();
  if (dongText) unit.push(dongText.endsWith('동') ? dongText : `${dongText}동`);
  // 주소 안에서 이미 가렸으면 또 붙이지 않는다
  if ((ho ?? '').trim() && !addressText.includes(HIDDEN_HO)) unit.push(HIDDEN_HO);
  const parts = [addressText];
  if (unit.length) parts.push(unit.join(' '));
  return parts.filter(Boolean).join(', ');
}

type Obj = Record<string, unknown>;

const isObject = (v: unknown): v is Obj => !!v && typeof v === 'object' && !Array.isArray(v);
const str = (v: unknown): string | null => (typeof v === 'string' ? v : null);
const num = (v: unknown): number | null => (typeof v === 'number' ? v : null);

function toEvidence(e: unknown): RiskEvidence | null {
  if (!isObject(e)) return null;
  return {
    section: str(e.section) ?? '',
    rankNo: str(e.rank_no),
    registeredAt: str(e.registered_at),
    holderMasked: str(e.holder_masked), // 판정 단계에서 이미 가린 값
  };
}

function toFinding(f: unknown): RiskFinding | null {
  if (!isObject(f) || typeof f.code !== 'string' || typeof f.level !== 'string') return null;
  const finding: RiskFinding = {
    code: f.code,
    level: f.level,
    reasonCode: str(f.reason_code) ?? '',
    evidence: Array.isArray(f.evidence)
      ? f.evidence.map(toEvidence).filter((e): e is RiskEvidence => e !== null)
      : [],
  };
  // values는 판정 단계에서 이미 camelCase 키로 만든 값이다. 있을 때만 넣는다
  if (isObject(f.values)) finding.values = f.values as RiskFinding['values'];
  if (typeof f.action_key === 'string') finding.actionKey = f.action_key;
  return finding;
}

/**
 * 결과 원본을 카드 props로 바꾼다. 형식이 맞지 않으면 null(화면은 fallbackText만 보여 준다).
 * ai#147 이전처럼 output이 이미 카드 props면 null을 돌려주고, 부르는 쪽이 원본을 그대로 쓴다.
 */
export function riskReportFromOutput(output: unknown): RiskReportCardProps | null {
  if (!isObject(output) || !isObject(output.data)) return null;
  const data = output.data;
  const counts = data.counts;
  if (!isObject(counts) || !Array.isArray(data.findings)) return null;
  const salePrice = isObject(data.sale_price) ? data.sale_price : null;

  return {
    overallLevel: str(data.overall_level) ?? '',
    counts: {
      signal: num(counts.signal) ?? 0,
      checkNeeded: num(counts.check_needed) ?? 0,
      unknown: num(counts.unknown) ?? 0,
    },
    addressMasked: maskAddressForCard(str(data.address), str(data.dong), str(data.ho)),
    depositKrw: num(data.deposit_krw),
    issuedDate: str(data.issued_date),
    issuedDateWarning: data.issued_date_warning === true,
    salePrice: salePrice
      ? { amountKrw: num(salePrice.amount_krw), basis: str(salePrice.basis) ?? '' }
      : null,
    findings: data.findings.map(toFinding).filter((f): f is RiskFinding => f !== null),
    uncheckedItems: Array.isArray(data.unchecked_items)
      ? data.unchecked_items.filter((v): v is string => typeof v === 'string')
      : [],
    notices: Array.isArray(data.notices)
      ? data.notices
          .filter(isObject)
          .map((n) => ({ code: str(n.code) ?? '', text: str(n.text) ?? '' }))
      : [],
    analyzedAt: str(data.analyzed_at),
  };
}
