import type { ReactNode } from 'react';
import { CardRenderer } from '@/components/cards/CardRenderer';
import { EmptyState } from '@/components/ui/EmptyState';
import type { UiComponent } from '@/features/chat/types';
import { riskReportFromOutput } from '@/features/risk/riskReportFromOutput';
import { policyPropsFromOutput, regionPropsFromOutput } from './resultCardProps';
import type { RunPhase } from './useToolRun';
import { RESULT_CARD_TYPE, type AnalysisResult, type ResultToolName } from './types';

/** 카드 형식이 맞지 않을 때만 보이는 안내. 결과 조회에는 카드 요약 문구(fallbackText)가 없다[확인]. */
const FALLBACK_TEXT = '결과를 받았지만 카드로 보여 주지 못했어요. 잠시 후 다시 시도해주세요.';

/** Tool별 결과 원본(ToolResult) → 카드 props 변환. 없는 Tool은 원본을 그대로 넘긴다. */
const TO_CARD_PROPS: Partial<Record<ResultToolName, (output: unknown) => object | null>> = {
  recommend_regions: regionPropsFromOutput,
  judge_eligibility: policyPropsFromOutput,
  analyze_risk: riskReportFromOutput,
};

/**
 * 결과 조회 응답(GET /api/v1/results/{id})을 카드 하나로 보여 준다.
 * output은 Tool 결과 원본(ToolResult)이라 ai Card Adapter와 같은 규칙으로 카드 props로 바꾼다.
 * 수치·판정은 원본 그대로다(NFR-014). 바꿀 수 없으면 원본을 넘기고, CardRenderer가 fallbackText만 보여 준다.
 */
function toResultCard(result: AnalysisResult): UiComponent {
  const converted = TO_CARD_PROPS[result.tool]?.(result.output) ?? null;
  return {
    componentId: `result_${result.id}`,
    type: RESULT_CARD_TYPE[result.tool],
    resultId: result.id,
    schemaVersion: 1,
    props: converted ? { ...converted } : result.output,
    fallbackText: FALLBACK_TEXT,
  };
}

interface ToolRunResultProps {
  phase: RunPhase;
  statusText: string;
  result: AnalysisResult | null;
  errorText: string | null;
  /** 실행 전에 보여 줄 안내 */
  idle: ReactNode;
}

/** 탭 오른쪽 결과 영역: 실행 전 안내 → 진행 문구 → 결과 카드 또는 오류. */
export function ToolRunResult({ phase, statusText, result, errorText, idle }: ToolRunResultProps) {
  if (phase === 'idle') return <EmptyState>{idle}</EmptyState>;
  if (phase === 'running') {
    return (
      <p
        role="status"
        aria-live="polite"
        className="m-0 flex items-center gap-3 rounded-2xl bg-sand px-4 py-3 text-sm text-mute"
      >
        <span
          aria-hidden="true"
          className="size-4 shrink-0 animate-spin rounded-full border-2 border-line border-t-coral motion-reduce:animate-none"
        />
        {statusText || '처리하고 있어요'}
      </p>
    );
  }
  if (phase === 'error' || !result) {
    return (
      <p role="alert" className="m-0 rounded-2xl bg-sand px-4 py-3 text-sm font-semibold text-bad">
        {errorText ?? '잠시 후 다시 시도해주세요.'}
      </p>
    );
  }
  return (
    <div>
      <CardRenderer component={toResultCard(result)} />
      <p className="m-0 text-xs text-mute">
        결과 ID {result.id}
        {result.ruleVersion && ` · 규칙 ${result.ruleVersion}`}
        {result.dataVersion && ` · 데이터 ${result.dataVersion}`}
      </p>
    </div>
  );
}
