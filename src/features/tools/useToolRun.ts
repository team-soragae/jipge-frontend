import { useState } from 'react';
import { errorMessage } from '@/api/client';
import { useEventStream } from '@/hooks/useEventStream';
import { fetchResult, runEventsUrl } from './toolsApi';
import type { AnalysisResult, RunDone } from './types';

export type RunPhase = 'idle' | 'running' | 'done' | 'error';

interface RunState {
  phase: RunPhase;
  statusText: string;
  result: AnalysisResult | null;
  errorText: string | null;
}

const IDLE: RunState = { phase: 'idle', statusText: '', result: null, errorText: null };

/** 실행 접수 함수가 돌려줄 값. eventsUrl이 없으면 runId로 실행 SSE 주소를 만든다. */
type AcceptRun = () => Promise<{ runId: string; eventsUrl?: string }>;

/**
 * 탭 실행 한 건: 접수(202) → 실행 SSE(status·done·error) → 결과 조회(GET /api/v1/results/{id}).
 * 지역추천·지원정책 탭과 위험분석 "분석 진행"이 같이 쓴다.
 */
export function useToolRun() {
  const [state, setState] = useState<RunState>(IDLE);
  const [eventsUrl, setEventsUrl] = useState<string | null>(null);

  const fail = (errorText: string) => {
    setEventsUrl(null);
    setState((s) => ({ ...s, phase: 'error', statusText: '', errorText }));
  };

  useEventStream<RunDone>(eventsUrl, {
    onStatus: (data) => setState((s) => ({ ...s, statusText: data.message })),
    onDone: async ({ resultId }) => {
      setEventsUrl(null);
      setState((s) => ({ ...s, statusText: '결과를 불러오고 있어요' }));
      try {
        const result = await fetchResult(resultId);
        setState({ phase: 'done', statusText: '', result, errorText: null });
      } catch (error) {
        fail(errorMessage(error));
      }
    },
    onError: (data) => fail(data.detail),
  });

  const start = async (accept: AcceptRun) => {
    setEventsUrl(null);
    setState({
      phase: 'running',
      statusText: '요청을 보내고 있어요',
      result: null,
      errorText: null,
    });
    try {
      const run = await accept();
      setEventsUrl(run.eventsUrl ?? runEventsUrl(run.runId));
    } catch (error) {
      fail(errorMessage(error));
    }
  };

  const reset = () => {
    setEventsUrl(null);
    setState(IDLE);
  };

  return { ...state, isRunning: state.phase === 'running', start, reset };
}
