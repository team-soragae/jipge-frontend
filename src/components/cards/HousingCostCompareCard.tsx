import type { HousingCostCardProps } from './cardProps';
import { formatManwon } from './cardFormat';

/**
 * 지원 전후 월 주거비 비교(REQ-038, 탭 전용). 금액은 서버 계산값 그대로다(정책 판정 명세 6.3).
 * 실제 수급이 정해진 금액이 아니라서 늘 "예상"이라고 적는다.
 */
export function HousingCostCompareCard({ props }: { props: HousingCostCardProps }) {
  const { comparisons, missingFields, evaluationDate } = props;
  return (
    <div>
      {comparisons.length === 0 ? (
        <p className="m-0 text-sm">비교할 수 있는 지원정책이 없어요.</p>
      ) : (
        <ul className="m-0 grid gap-2.5 p-0">
          {comparisons.map((c) => (
            <li key={c.policyId} className="list-none rounded-xl border border-line px-3 py-2.5">
              <b>{c.policyName}</b>
              <p className="mt-1 mb-0 text-sm">
                월 주거비 {formatManwon(c.beforeMonthlyKrw)} →{' '}
                <b className="text-ok">{formatManwon(c.afterMonthlyKrw)}</b>
              </p>
              <p className="mt-0.5 mb-0 text-xs text-mute">
                월 지원 {formatManwon(c.monthlySupportKrw)}
                {c.supportMonths != null && ` · 최대 ${c.supportMonths}개월`}
              </p>
            </li>
          ))}
        </ul>
      )}
      {missingFields.length > 0 && (
        <p className="mt-2 mb-0 text-sm">
          비교하려면 더 알려주세요: {missingFields.map((f) => f.label).join(', ')}
        </p>
      )}
      <p className="mt-2 mb-0 text-xs text-mute">
        {evaluationDate && `${evaluationDate} 기준 · `}예상 금액이며, 실제 지원액은 담당 기관 심사로
        정해져요. 월 주거비는 월세와 관리비를 더한 값이에요.
      </p>
    </div>
  );
}
