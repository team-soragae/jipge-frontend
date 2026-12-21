import { useEventStream } from '@/hooks/useEventStream';
import type { TurnDone, TurnEventHandlers } from './sseEvents';

/** 채팅 턴 SSE 구독(GET /ai/v1/turns/{turnId}/events). 연결·재연결·중복 처리는 useEventStream이 한다. */
export function useTurnEvents(eventsUrl: string | null, handlers: TurnEventHandlers) {
  useEventStream<TurnDone>(eventsUrl, handlers);
}
