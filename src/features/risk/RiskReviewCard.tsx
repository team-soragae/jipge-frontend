import { useEffect, useRef } from 'react';
import { Button } from '@/components/ui/Button';
import { ToolRunResult } from '@/features/tools/ToolRunResult';
import { useRiskCardContext } from './riskCardContext';
import { RiskReviewPanel } from './RiskReviewPanel';
import { RiskUploadForm } from './RiskUploadForm';
import { useRiskFlow } from './useRiskFlow';

interface RiskReviewCardProps {
  componentId: string;
  /** 같은 AI 메시지에 결과 카드(RiskReportCard)가 붙어 있으면 읽기 전용 */
  isReadOnly: boolean;
}

/**
 * 채팅 위험분석 카드(RiskReviewCard, 화면설계서 4.5). 카드 하나가 입력 → 추출 → 확인 → 분석 진행까지
 * 화면만 바꿔 가며 처리하고, 부품은 S08과 같다.
 * - props에는 등기부 값이 없고 서류 상태도 조회하지 않는다. 다시 열면 결과 카드 유무로만 정한다.
 * - 새로고침하면 진행 중인 서류를 이어서 열지 않고 다시 올리게 한다(서류는 1시간 뒤 삭제).
 * - 분석이 끝나면 대화 메시지를 다시 불러와 결과 카드를 그린다. 대화 정보가 없으면 결과를 카드 안에 보여 준다.
 */
export function RiskReviewCard({ componentId, isReadOnly }: RiskReviewCardProps) {
  const chat = useRiskCardContext();
  const { upload, analysis, isBusy, submit, analyze, cancel, restart } = useRiskFlow();
  const reportedRef = useRef(false);

  useEffect(() => {
    if (analysis.phase !== 'done' || reportedRef.current || !chat?.conversationId) return;
    reportedRef.current = true;
    chat.onAnalyzed();
  }, [analysis.phase, chat]);

  if (isReadOnly) {
    return (
      <p className="m-0 text-sm text-mute">분석을 마쳤어요. 결과는 아래 보고서 카드에 있어요.</p>
    );
  }

  const handleAnalyze = () =>
    analyze(
      chat?.conversationId
        ? { conversationId: chat.conversationId, inputComponentId: componentId }
        : undefined,
    );

  return (
    <div className="grid gap-3">
      {upload.phase !== 'review' && analysis.phase === 'idle' && (
        <RiskUploadForm isBusy={isBusy} isReading={upload.phase === 'reading'} onSubmit={submit} />
      )}
      {upload.phase === 'reading' && (
        <p role="status" className="m-0 text-sm text-mute">
          {upload.statusText || '등기부를 읽고 있어요'}
        </p>
      )}
      {upload.phase === 'error' && (
        <p role="alert" className="m-0 text-sm font-semibold text-bad">
          {upload.errorText}
        </p>
      )}
      {upload.phase === 'review' && upload.registry && analysis.phase === 'idle' && (
        <RiskReviewPanel
          registry={upload.registry}
          isAnalyzing={analysis.isRunning}
          errorText={upload.errorText}
          onAnalyze={handleAnalyze}
          onCancel={() => void cancel()}
        />
      )}
      {analysis.phase !== 'idle' &&
        (analysis.phase === 'done' && chat?.conversationId ? (
          <p className="m-0 text-sm text-mute">분석을 마쳤어요. 보고서를 불러오고 있어요.</p>
        ) : (
          <ToolRunResult {...analysis} idle={null} />
        ))}
      {analysis.phase === 'error' && (
        <Button onClick={restart} className="justify-self-start">
          다시 올리기
        </Button>
      )}
    </div>
  );
}
