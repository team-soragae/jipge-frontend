import type { PolicyCardProps, PolicyItem } from './cardProps';
import { CONDITION_RESULT_LABEL, ELIGIBILITY_LABEL, formatManwon, safeHttpUrl } from './cardFormat';

function PolicyBlock({ policy }: { policy: PolicyItem }) {
  const status = ELIGIBILITY_LABEL[policy.status] ?? { text: policy.status, tone: 'bg-sand' };
  const applyUrl = safeHttpUrl(policy.apply?.url);
  const cost = policy.costComparison;
  const benefit = policy.benefit;

  return (
    <li className="list-none rounded-xl border border-line px-3 py-2.5">
      <div className="flex flex-wrap items-center gap-1.5">
        <b>{policy.policyName}</b>
        <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${status.tone}`}>
          {status.text}
        </span>
      </div>

      {benefit?.monthlyAmountKrw != null && (
        <p className="mt-1 mb-0 text-sm">
          월 최대 {formatManwon(benefit.monthlyAmountKrw)}
          {benefit.maxMonths != null && ` · 최대 ${benefit.maxMonths}개월`}
          {benefit.totalMaxKrw != null && ` · 총 ${formatManwon(benefit.totalMaxKrw)}`}
        </p>
      )}

      {cost && (
        <p className="mt-1 mb-0 text-sm">
          월 주거비 {formatManwon(cost.beforeMonthlyKrw)} →{' '}
          <b className="text-ok">{formatManwon(cost.afterMonthlyKrw)}</b>
          <span className="text-mute"> (지원 {formatManwon(cost.monthlySupportKrw)})</span>
        </p>
      )}

      {policy.conditions.length > 0 && (
        <details className="mt-1.5">
          <summary className="cursor-pointer text-sm font-semibold text-mute">조건별 판정</summary>
          <ul className="mt-1 mb-0 grid gap-1.5 p-0 text-sm">
            {policy.conditions.map((c) => (
              <li key={c.conditionId} className="list-none">
                <span className="font-semibold">
                  {CONDITION_RESULT_LABEL[c.result] ?? c.result}
                </span>{' '}
                {c.criterionText}
                {c.safeActual && <span className="text-mute"> (입력: {c.safeActual})</span>}
                <span className="block text-xs text-mute">
                  근거: {c.source.title}
                  {c.source.page != null && ` ${c.source.page}쪽`}
                </span>
              </li>
            ))}
          </ul>
        </details>
      )}

      {policy.notices.map((n) => (
        <p key={n.code} className="mt-1 mb-0 text-[13px] text-warn">
          {n.message}
        </p>
      ))}

      {(policy.apply?.periodText || applyUrl) && (
        <p className="mt-1.5 mb-0 text-[13px] text-mute">
          {policy.apply.periodText}
          {applyUrl && (
            <>
              {policy.apply.periodText && ' · '}
              <a
                href={applyUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-coral-ink"
              >
                신청 안내
              </a>
            </>
          )}
        </p>
      )}
    </li>
  );
}

/**
 * 지원정책 판정 결과(REQ-033~035·038). props는 jipge-ai policy_judge_eligibility 7절.
 * 판정은 규칙 엔진 결과 그대로이고, 최종 심사 안내를 함께 둔다(NFR-005).
 */
export function PolicyResultCard({ props }: { props: PolicyCardProps }) {
  const { policies, missingFields, ruleVersion, evaluationDate } = props;
  return (
    <div>
      <ul className="m-0 grid gap-2.5 p-0">
        {policies.map((p) => (
          <PolicyBlock key={p.policyId} policy={p} />
        ))}
      </ul>
      {missingFields.length > 0 && (
        <p className="mt-2 mb-0 text-sm">
          더 알려주시면 정확해져요: {missingFields.map((f) => f.label).join(', ')}
        </p>
      )}
      <p className="mt-2 mb-0 text-xs text-mute">
        {[ruleVersion && `기준 ${ruleVersion}`, evaluationDate && `${evaluationDate} 판정`]
          .filter(Boolean)
          .join(' · ')}
        {(ruleVersion || evaluationDate) && ' · '}
        입력한 정보 기준이며, 실제 수급 여부는 담당 기관 심사로 정해져요.
      </p>
    </div>
  );
}
