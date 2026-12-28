import { useToolRun } from '@/features/tools/useToolRun';
import { analyzeDocument } from './riskApi';
import type { AnalyzeTarget, UploadAddress } from './types';
import { useRegistryUpload } from './useRegistryUpload';

/**
 * 위험분석 한 건의 흐름: 업로드 → 추출 → 확인 → "분석 진행" → 결과.
 * S08 탭과 채팅 위험분석 카드(RiskReviewCard)가 같이 쓴다(화면설계서 4.5).
 * 채팅 카드는 analyze에 대화·입력 카드 id를 넘긴다.
 */
export function useRiskFlow() {
  const upload = useRegistryUpload();
  const analysis = useToolRun();

  /** 0 기본 정보·업로드, 1 추출값 확인, 2 분석 진행, 3 보고서 */
  const step =
    analysis.phase === 'done'
      ? 3
      : analysis.phase !== 'idle'
        ? 2
        : upload.phase === 'review'
          ? 1
          : 0;
  const isBusy = upload.phase === 'reading' || analysis.isRunning;

  const submit = (file: File, address: UploadAddress, deposit: number) => {
    if (isBusy) return;
    analysis.reset();
    void upload.upload(file, address, deposit);
  };

  const analyze = (target?: AnalyzeTarget) => {
    const { documentId } = upload;
    if (!documentId || analysis.isRunning) return;
    void analysis.start(() => analyzeDocument(documentId, target));
  };

  const cancel = async () => {
    if (await upload.cancel()) analysis.reset();
  };

  /** 분석 실패(RISK_ANALYSIS_FAILED 등) 뒤 처음부터 다시 올리기. 원본은 서버에서 이미 지워졌다. */
  const restart = () => {
    analysis.reset();
    upload.reset();
  };

  return { upload, analysis, step, isBusy, submit, analyze, cancel, restart };
}
