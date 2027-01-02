import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { PageContainer } from '@/components/layout/PageContainer';
import { Box } from '@/components/ui/Box';
import { Button } from '@/components/ui/Button';
import { MockNotice } from '@/components/ui/Notice';
import { LoginRequired } from '@/features/auth/LoginRequired';
import { useMe } from '@/features/auth/useMe';
import { RiskHistory } from '@/features/risk/RiskHistory';
import { RISK_HISTORY_KEY } from '@/features/risk/riskApi';
import { RiskReviewPanel } from '@/features/risk/RiskReviewPanel';
import { RiskUploadForm } from '@/features/risk/RiskUploadForm';
import { useRiskFlow } from '@/features/risk/useRiskFlow';
import { IS_TEST_MODE } from '@/features/testMode/testMode';
import { TestRiskSamples } from '@/features/testMode/TestRiskSamples';
import { ToolRunResult } from '@/features/tools/ToolRunResult';

const STEPS = ['기본 정보·업로드', '추출값 확인', '분석 진행', '보고서'];

/** 등기부만으로 확인할 수 없는 항목(REQ-044, 보고서 하단 고정) */
const LIMITS = ['선순위 임차인', '국세·지방세 체납', '위반건축물', '집주인 본인 확인'];

/**
 * S08 위험분석: 주소·보증금 입력 → 등기부 업로드 → 추출값 확인 → "분석 진행" → 3단계 보고서 → 이력.
 * 회원 전용(D-03). 화면 검사는 안내용이고 서버가 다시 검사한다.
 * 업로드 폼·확인 패널은 채팅 위험분석 카드와 같은 부품이다(화면설계서 4.5).
 * 탭에서는 대화가 없으므로 분석이 끝나면 결과를 바로 조회해 보여 주고 이력을 새로 읽는다.
 */
export function RiskPage() {
  const { isMember, isLoading } = useMe();
  const queryClient = useQueryClient();
  const { upload, analysis, step, isBusy, submit, analyze, cancel, restart } = useRiskFlow();

  useEffect(() => {
    if (analysis.phase === 'done')
      void queryClient.invalidateQueries({ queryKey: RISK_HISTORY_KEY });
  }, [analysis.phase, queryClient]);

  return (
    <PageContainer
      title="계약 전 위험분석"
      description="등기부등본을 올리면 주요 항목을 읽고, 확인을 마친 뒤 위험 신호를 알려드려요."
    >
      {!isLoading && !isMember ? (
        <LoginRequired feature="위험분석" />
      ) : (
        <>
          <ol className="mb-5 flex list-none flex-wrap gap-1.5 p-0">
            {STEPS.map((label, i) => (
              <li
                key={label}
                aria-current={i === step ? 'step' : undefined}
                className={`rounded-full border px-3 py-1 text-[13px] font-semibold ${
                  i === step ? 'border-coral bg-coral-soft text-coral-ink' : 'border-line text-mute'
                }`}
              >
                {i + 1}. {label}
              </li>
            ))}
          </ol>
          <MockNotice />
          {/* 외부 테스트 기간에는 가짜 등기부를 골라 내려받아 바로 올려 볼 수 있게 한다. */}
          {IS_TEST_MODE && <TestRiskSamples />}
          <div className="grid grid-cols-1 items-start gap-5 md:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
            <Box tone="sand">
              <RiskUploadForm
                isBusy={isBusy}
                isReading={upload.phase === 'reading'}
                onSubmit={submit}
              />
            </Box>
            <div className="grid gap-4">
              {upload.phase === 'reading' && (
                <p role="status" className="m-0 rounded-2xl bg-sand px-4 py-3 text-sm text-mute">
                  {upload.statusText || '등기부를 읽고 있어요'}
                </p>
              )}
              {upload.phase === 'error' && (
                <p
                  role="alert"
                  className="m-0 rounded-2xl bg-sand px-4 py-3 text-sm font-semibold text-bad"
                >
                  {upload.errorText}
                </p>
              )}
              {upload.phase === 'review' && upload.registry && (
                <Box>
                  <RiskReviewPanel
                    registry={upload.registry}
                    isAnalyzing={analysis.isRunning}
                    errorText={upload.errorText}
                    onAnalyze={() => analyze()}
                    onCancel={() => void cancel()}
                  />
                </Box>
              )}
              {analysis.phase !== 'idle' && <ToolRunResult {...analysis} idle={null} />}
              {analysis.phase === 'error' && (
                <Button onClick={restart} className="justify-self-start">
                  다시 올리기
                </Button>
              )}
              <Box>
                <h2 className="m-0 mb-2 text-base font-bold">결과는 3단계로 알려드려요</h2>
                <ul className="m-0 grid gap-1.5 p-0 text-sm">
                  <li className="list-none">
                    <span className="font-bold text-ok">위험 신호 없음</span>
                  </li>
                  <li className="list-none">
                    <span className="font-bold text-warn">확인 필요</span>
                  </li>
                  <li className="list-none">
                    <span className="font-bold text-bad">위험 신호 있음</span>
                  </li>
                </ul>
                <p className="mt-3 mb-1 text-[13px] font-semibold text-mute">
                  등기부만으로 확인할 수 없는 항목
                </p>
                <p className="m-0 text-[13px] text-mute">{LIMITS.join(' · ')}</p>
                <p className="mt-3 mb-0 text-xs text-mute">법률·금융 전문 판단이 아니에요.</p>
              </Box>
              {isMember && <RiskHistory />}
            </div>
          </div>
        </>
      )}
    </PageContainer>
  );
}
