import type { WhatIfCardProps } from './cardProps';
import { PolicyResultCard } from './PolicyResultCard';

/**
 * What-if 재판정 결과(REQ-037). 바꾼 조건을 위에 적고, 판정은 정책 판정 카드와 같은 모양으로 그린다.
 * 가정한 결과라 실제 조건 카드를 대신하지 않는다(상태 설계서: supersede 대상 아님).
 */
export function WhatIfResultCard({ props }: { props: WhatIfCardProps }) {
  return (
    <div>
      <div className="mb-2 rounded-xl bg-sand px-3 py-2 text-sm">
        <span className="font-bold">가정 결과</span>
        <span className="text-mute"> · 실제 조건은 바뀌지 않아요</span>
        {props.assumptions.length > 0 && (
          <ul className="mt-1 mb-0 grid gap-0.5 p-0">
            {props.assumptions.map((a) => (
              <li key={a.path} className="list-none">
                {a.label} → <b>{a.valueText}</b>
              </li>
            ))}
          </ul>
        )}
      </div>
      <PolicyResultCard props={props} />
    </div>
  );
}
