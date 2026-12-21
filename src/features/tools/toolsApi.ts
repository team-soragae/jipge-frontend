import { http } from '@/api/client';
import type { AnalysisResult, RunAccepted, TabToolName } from './types';

/**
 * 탭에서 Tool을 실행한다(FastAPI, 202). LLM을 쓰지 않아 AI 질문 횟수에 넣지 않는다.
 * input 형식은 API 명세에 아직 없다[확인]. Tool 입력 명세의 state 경로(camelCase)를 따른다.
 */
export async function createToolRun(
  tool: TabToolName,
  input: Record<string, unknown>,
): Promise<RunAccepted> {
  const { data } = await http.post<RunAccepted>(`/ai/v1/tools/${encodeURIComponent(tool)}/runs`, {
    clientRunId: crypto.randomUUID(),
    input,
  });
  return data;
}

/** 실행 SSE 주소. 등기부 업로드·분석 진행 응답은 runId만 주므로 여기서 만든다. */
export const runEventsUrl = (runId: string) => `/ai/v1/runs/${encodeURIComponent(runId)}/events`;

/** 실행 결과를 받는다(Spring). */
export async function fetchResult(resultId: string): Promise<AnalysisResult> {
  const { data } = await http.get<AnalysisResult>(
    `/api/v1/results/${encodeURIComponent(resultId)}`,
  );
  return data;
}
