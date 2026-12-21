import type { ReactNode } from 'react';
import { CardRenderer } from '@/components/cards/CardRenderer';
import { EmptyState } from '@/components/ui/EmptyState';
import type { UiComponent } from '@/features/chat/types';
import type { RunPhase } from './useToolRun';
import { RESULT_CARD_TYPE, type AnalysisResult } from './types';

/**
 * 결과 조회 응답을 카드 하나로 보여 준다.
 * 결과 조회(GET /api/v1/results/{id})에는 카드 요약 문구(fallbackText)가 없다[확인].
 * 그래서 M1에서는 수치를 만들지 않고 "받았다"는 사실과 기준 버전만 보여 준다(NFR-014).
 */
function toResultCard(result: AnalysisResult): UiComponent {
  return {
    componentId: `result_${result.id}`,
    type: RESULT_CARD_TYPE[result.tool],
    resultId: result.id,
    schemaVersion: 1,
    props: result.output,
    fallbackText: '결과를 받았어요. 상세 카드는 카드 형식이 정해지면 보여드려요.',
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
      <p role="status" className="m-0 rounded-2xl bg-sand px-4 py-3 text-sm text-mute">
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
