import { Button } from '@/components/ui/Button';
import { ExtractedFields } from './ExtractedFields';
import { FIELD_LABEL, type RegistryDocument } from './types';

interface RiskReviewPanelProps {
  registry: RegistryDocument;
  isAnalyzing: boolean;
  /** 취소가 거절됐을 때(409 분석 중) 문구 */
  errorText?: string | null;
  onAnalyze: () => void;
  onCancel: () => void;
}

/**
 * 추출값 확인 + "분석 진행"(REQ-041·042). S08 탭과 채팅 위험분석 카드가 같이 쓴다.
 * 발급일·주소·소유자가 비면 버튼을 끈다. 서버도 다시 검사해 422를 준다.
 */
export function RiskReviewPanel({
  registry,
  isAnalyzing,
  errorText,
  onAnalyze,
  onCancel,
}: RiskReviewPanelProps) {
  const missingRequired = registry.missingRequired;
  return (
    <div>
      <h2 className="m-0 mb-1 text-base font-bold">읽은 내용을 확인해 주세요</h2>
      <p className="mt-0 mb-3 text-[13px] text-mute">
        등기부와 다르면 분석 전에 알려주세요. 원본은 1시간 안에 지워져요.
      </p>
      <ExtractedFields fields={registry.fields} />
      {registry.issuedDateWarning && (
        <p className="mt-3 mb-0 text-[13px] font-semibold text-warn">
          발급일이 1개월을 넘었어요. 최신 등기부로 다시 확인하는 걸 권해요.
        </p>
      )}
      {missingRequired.length > 0 && (
        <p className="mt-3 mb-0 text-[13px] font-semibold text-bad">
          필수 항목이 비어 있어요: {missingRequired.map((k) => FIELD_LABEL[k] ?? k).join(', ')}
        </p>
      )}
      {errorText && (
        <p role="alert" className="mt-3 mb-0 text-[13px] font-semibold text-bad">
          {errorText}
        </p>
      )}
      <div className="mt-4 flex gap-2">
        <Button
          variant="primary"
          onClick={onAnalyze}
          disabled={isAnalyzing || missingRequired.length > 0}
        >
          {isAnalyzing ? '분석하고 있어요' : '분석 진행'}
        </Button>
        <Button onClick={onCancel} disabled={isAnalyzing}>
          취소
        </Button>
      </div>
    </div>
  );
}
