import type { RiskFinding, RiskReportCardProps } from './cardProps';
import {
  formatManwon,
  REGISTRY_SECTION_LABEL,
  RISK_ACTION_LABEL,
  RISK_FINDING_LABEL,
  RISK_LEVEL_LABEL,
  RISK_LEVEL_ORDER,
  RISK_UNCHECKED_LABEL,
  SALE_PRICE_BASIS_LABEL,
} from './cardFormat';

const levelOf = (level: string) => RISK_LEVEL_LABEL[level] ?? { text: level, tone: 'bg-sand' };

/** 보증금 비율 숫자. 서버 값을 그대로 쓰고 화면에서는 소수 첫째 자리까지만 보여 준다(설계서 7.2.1). */
function RatioLine({ values }: { values: NonNullable<RiskFinding['values']> }) {
  const ratio = values.ratioPercent;
  return (
    <span className="block text-xs text-mute">
      {ratio != null
        ? `(채권최고액 + 보증금) ÷ 시세 = ${ratio.toFixed(1)}%`
        : '시세가 없어 비율을 계산하지 못했어요'}
      {values.maxClaimTotalKrw != null &&
        ` · 채권최고액 합계 ${formatManwon(values.maxClaimTotalKrw)}`}
    </span>
  );
}

function FindingRow({ finding }: { finding: RiskFinding }) {
  const level = levelOf(finding.level);
  const action = finding.actionKey ? RISK_ACTION_LABEL[finding.actionKey] : null;
  return (
    <li className="list-none">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${level.tone}`}>
          {level.text}
        </span>
        <b>{RISK_FINDING_LABEL[finding.code] ?? finding.code}</b>
      </div>
      {finding.evidence.map((e, i) => (
        <span key={i} className="block text-xs text-mute">
          {[
            REGISTRY_SECTION_LABEL[e.section] ?? e.section,
            e.rankNo && `순위 ${e.rankNo}`,
            e.registeredAt && `접수 ${e.registeredAt}`,
            e.holderMasked,
          ]
            .filter(Boolean)
            .join(' · ')}
        </span>
      ))}
      {finding.code === 'DEPOSIT_RATIO' && finding.values && <RatioLine values={finding.values} />}
      {action && finding.level !== 'NO_SIGNAL' && (
        <span className="block text-[13px] text-coral-ink">{action}</span>
      )}
    </li>
  );
}

/**
 * 위험분석 보고서 요약(REQ-043·044·046). props는 jipge-ai report_card.py(ai#132), 설계서 9.2절.
 * 등급·개수·항목 결과는 규칙 엔진 값을 그대로 보여 주고, 계약 여부를 단정하지 않는다(설계서 8.2).
 */
export function RiskReportCard({ props }: { props: RiskReportCardProps }) {
  const overall = levelOf(props.overallLevel);
  const { counts, salePrice } = props;
  const findings = [...props.findings].sort(
    (a, b) => (RISK_LEVEL_ORDER[a.level] ?? 9) - (RISK_LEVEL_ORDER[b.level] ?? 9),
  );
  const flagged = findings.filter((f) => f.level !== 'NO_SIGNAL');
  const clear = findings.filter((f) => f.level === 'NO_SIGNAL');

  return (
    <div>
      <div className="flex flex-wrap items-center gap-1.5">
        <span className={`rounded-full px-2.5 py-0.5 text-sm font-bold ${overall.tone}`}>
          {overall.text}
        </span>
        <span className="text-sm text-mute">
          위험 신호 {counts.signal}건 · 확인 필요 {counts.checkNeeded}건 · 확인 불가{' '}
          {counts.unknown}건
        </span>
      </div>

      <p className="mt-1.5 mb-0 text-sm">
        {props.addressMasked}
        {props.depositKrw != null && (
          <span className="text-mute"> · 보증금 {formatManwon(props.depositKrw)}</span>
        )}
      </p>
      <p className="mt-0.5 mb-0 text-xs text-mute">
        {props.issuedDate && `발급일 ${props.issuedDate}`}
        {props.issuedDateWarning && <b className="text-warn"> (발급 1개월 초과)</b>}
        {salePrice &&
          ` · 매매 시세 ${salePrice.amountKrw != null ? `${formatManwon(salePrice.amountKrw)} ` : ''}(${SALE_PRICE_BASIS_LABEL[salePrice.basis] ?? salePrice.basis})`}
      </p>

      {flagged.length > 0 && (
        <ul className="mt-2 mb-0 grid gap-1.5 p-0 text-sm">
          {flagged.map((f) => (
            <FindingRow key={f.code} finding={f} />
          ))}
        </ul>
      )}
      {clear.length > 0 && (
        <details className="mt-1.5">
          <summary className="cursor-pointer text-sm font-semibold text-mute">
            위험 신호 없음 {clear.length}개 항목
          </summary>
          <p className="mt-1 mb-0 text-sm text-mute">
            {clear.map((f) => RISK_FINDING_LABEL[f.code] ?? f.code).join(', ')}
          </p>
        </details>
      )}

      {props.uncheckedItems.length > 0 && (
        <p className="mt-2 mb-0 text-sm">
          <span className="font-semibold">등기부만으로 확인할 수 없는 항목:</span>{' '}
          {props.uncheckedItems.map((c) => RISK_UNCHECKED_LABEL[c] ?? c).join(', ')}
        </p>
      )}

      {props.notices.map((n) => (
        <p key={n.code} className="mt-1 mb-0 text-xs text-mute">
          {n.text}
        </p>
      ))}
    </div>
  );
}
