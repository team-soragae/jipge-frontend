import type { EventStreamHandlers } from '@/hooks/useEventStream';

/** 채팅 턴 done 이벤트 data(API 명세서 v2.0). */
export interface TurnDone {
  assistantMessageId: string;
  stateVersion: number;
}

/** 채팅 턴 SSE 핸들러. 이벤트 형식은 useEventStream과 같다. */
export type TurnEventHandlers = EventStreamHandlers<TurnDone>;
