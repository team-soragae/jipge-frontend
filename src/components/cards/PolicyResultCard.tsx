import { useState } from 'react';
import type { PolicyCardProps, PolicyCondition, PolicyItem } from './cardProps';
import {
  APPLY_STATUS_LABEL,
  CONDITION_RESULT_LABEL,
  ELIGIBILITY_LABEL,
  applyStatusLabel,
  formatManwon,
  safeHttpUrl,
} from './cardFormat';

/** "직접 확인해 주세요"에서 처음에 보여 줄 조건 수. 나머지는 "나머지 n개 보기"로 연다. */
const CHECK_PREVIEW_COUNT = 3;

/**
 * 판정 상태 한 줄 요약. 조건 결과만 세어서 만든다(판정 규칙은 바꾸지 않음).
 * "받을 수 있어요"·"가능성이 높아요"는 쓰지 않는다. 아직 모르는 조건이 남아 있을 수 있어서다.
 * null이면 요약 대신 판정 배지(충족·판정 미지원 등)를 그대로 보여 준다.
 */
function summaryLine(policy: PolicyItem, failed: PolicyCondition[], passed: number) {
  if (policy.status === 'ELIGIBLE') return null;
  const total = policy.conditions.length;
  if (failed.length > 0) {
    return {
      text: `이 조건 때문에 대상이 아니에요: ${failed.map((c) => c.criterionText).join(', ')}`,
      tone: 'text-bad',
    };
  }
  if (total === 0 || passed === total) return null;
  if (passed === 0) return { text: '아직 확인한 조건이 없어요', tone: 'text-ink' };
  return {
    text: `지금까지 걸리는 조건은 없어요 (${total}개 중 ${passed}개 확인)`,
    tone: 'text-ink',
  };
}

function PolicyBlock({ policy }: { policy: PolicyItem }) {
  const [isAllChecksOpen, setIsAllChecksOpen] = useState(false);

  const failed = policy.conditions.filter((c) => c.result === 'FAIL');
  const passed = policy.conditions.filter((c) => c.result === 'PASS').length;
  // PASS·FAIL이 아닌 조건(UNKNOWN 등)은 사용자가 직접 확인할 조건이다
  const toCheck = policy.conditions.filter((c) => c.result !== 'PASS' && c.result !== 'FAIL');
  const summary = summaryLine(policy, failed, passed);
  const status = ELIGIBILITY_LABEL[policy.status] ?? { text: policy.status, tone: 'bg-sand' };

  const applyText = applyStatusLabel(policy.apply?.applicationStatus);
  const applyTone =
    APPLY_STATUS_LABEL[policy.apply?.applicationStatus ?? '']?.tone ?? 'bg-sand text-mute';
  const applyUrl = safeHttpUrl(policy.apply?.url);
  const periodText = policy.apply?.periodText;
  const cost = policy.costComparison;
  const benefit = policy.benefit;

  // 걸리는 조건이 있으면 나머지를 확인해도 결과가 같아서 "직접 확인" 목록을 보여 주지 않는다
  const showChecks = failed.length === 0 && toCheck.length > 0;
  const shownChecks = isAllChecksOpen ? toCheck : toCheck.slice(0, CHECK_PREVIEW_COUNT);
  const hiddenCount = toCheck.length - CHECK_PREVIEW_COUNT;

  return (
    <li className="list-none rounded-xl border border-line px-3 py-2.5">
      <div className="flex flex-wrap items-center gap-1.5">
        <b>{policy.policyName}</b>
        {!summary && (
          <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${status.tone}`}>
            {status.text}
          </span>
        )}
        {applyText && (
          <span className={`ml-auto rounded-full px-2 py-0.5 text-xs font-bold ${applyTone}`}>
            {applyText}
          </span>
        )}
      </div>

      {summary && (
        <p className={`mt-1 mb-0 text-sm font-semibold ${summary.tone}`}>{summary.text}</p>
      )}

      {periodText && <p className="mt-0.5 mb-0 text-[13px] text-mute">신청 기간: {periodText}</p>}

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

      {showChecks && (
        <div className="mt-2 rounded-lg bg-sand px-3 py-2">
          <p className="m-0 text-sm font-bold">직접 확인해 주세요</p>
          <ul className="mt-1 mb-0 grid list-disc gap-0.5 pl-5 text-sm">
            {shownChecks.map((c) => (
              <li key={c.conditionId}>{c.criterionText}</li>
            ))}
          </ul>
          {hiddenCount > 0 && (
            <button
              type="button"
              className="mt-1 text-[13px] font-semibold text-mute underline"
              aria-expanded={isAllChecksOpen}
              onClick={() => setIsAllChecksOpen((open) => !open)}
            >
              {isAllChecksOpen ? '접기 ▴' : `나머지 ${hiddenCount}개 보기 ▾`}
            </button>
          )}
        </div>
      )}

      {policy.conditions.length > 0 && (
        <details className="mt-1.5">
          <summary className="text-sm font-semibold text-mute">조건별 판정과 근거</summary>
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

      {policy.notices.length > 0 && (
        <details className="mt-1">
          <summary className="text-sm font-semibold text-mute">유의사항</summary>
          <ul className="mt-1 mb-0 grid gap-1 p-0">
            {policy.notices.map((n) => (
              <li key={n.code} className="list-none text-[13px] text-warn">
                {n.message}
              </li>
            ))}
          </ul>
        </details>
      )}

      {applyUrl && (
        <p className="mt-1.5 mb-0 text-[13px]">
          <a
            href={applyUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-coral-ink"
          >
            신청 안내
          </a>
        </p>
      )}
    </li>
  );
}

/**
 * 지원정책 판정 결과(REQ-033~035·038). props는 jipge-ai policy_judge_eligibility 7절.
 * 판정은 규칙 엔진 결과 그대로다. 화면은 신청 상태 → 한 줄 요약 → 직접 확인할 조건 순으로 먼저 보여 주고,
 * 조건별 근거와 유의사항은 접어 둔다. 최종 심사 안내는 그대로 둔다(NFR-005).
 * What-if 카드(WhatIfResultCard)도 이 컴포넌트를 쓴다.
 */
export function PolicyResultCard({ props }: { props: PolicyCardProps }) {
  const { policies, ruleVersion, evaluationDate } = props;
  return (
    <div>
      <ul className="m-0 grid gap-2.5 p-0">
        {policies.map((p) => (
          <PolicyBlock key={p.policyId} policy={p} />
        ))}
      </ul>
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
