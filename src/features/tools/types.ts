import type { CardType } from '@/features/chat/types';

/** 탭에서 실행하는 Tool(API 명세서 v2.0 · 탭 실행). analyze_risk는 등기부 "분석 진행" API로만 실행한다. */
export type TabToolName = 'recommend_regions' | 'judge_eligibility' | 'compare_housing_cost';
export type ResultToolName = TabToolName | 'analyze_risk';

/** POST /ai/v1/tools/{tool}/runs 응답(202). */
export interface RunAccepted {
  runId: string;
  eventsUrl: string;
}

/** 실행 SSE done 이벤트 data. */
export interface RunDone {
  resultId: string;
}

/** GET /api/v1/results/{resultId} 응답. output은 Tool 결과 원본이다(NFR-014). */
export interface AnalysisResult {
  id: string;
  tool: ResultToolName;
  input: Record<string, unknown>;
  output: Record<string, unknown>;
  isWhatIf: boolean;
  stateVersion: number | null;
  ruleVersion: string | null;
  dataVersion: string | null;
  createdAt: string;
}

/** 결과를 보여 줄 카드 type(Agent 인터페이스 명세 6.2). */
export const RESULT_CARD_TYPE: Record<ResultToolName, CardType> = {
  recommend_regions: 'RegionRecommendationCard',
  judge_eligibility: 'PolicyResultCard',
  compare_housing_cost: 'HousingCostCompareCard',
  analyze_risk: 'RiskReportCard',
};
