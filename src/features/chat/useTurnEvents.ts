import { useEffect, useRef } from 'react';
import { SSE_EVENT_TYPES, type TurnEventHandlers } from './sseEvents';

/**
 * 턴 SSE 구독. eventsUrl이 null이면 연결하지 않는다.
 * - 브라우저 EventSource가 끊기면 Last-Event-ID를 붙여 스스로 다시 연결한다(NFR-028).
 * - 같은 이벤트 id는 한 번만 반영한다(재연결 중복 방지).
 * - done·error를 받거나 컴포넌트가 사라지면 연결을 닫는다.
 */
export function useTurnEvents(eventsUrl: string | null, handlers: TurnEventHandlers) {
  const handlersRef = useRef(handlers);
  useEffect(() => {
    handlersRef.current = handlers;
  });

  useEffect(() => {
    if (!eventsUrl) return;
    const source = new EventSource(eventsUrl, { withCredentials: true });
    const seen = new Set<string>();

    const listener = (event: MessageEvent<string>) => {
      if (event.lastEventId) {
        if (seen.has(event.lastEventId)) return;
        seen.add(event.lastEventId);
      }
      const data: unknown = JSON.parse(event.data);
      const h = handlersRef.current;
      switch (event.type) {
        case 'status':
          h.onStatus?.(data as Parameters<NonNullable<TurnEventHandlers['onStatus']>>[0]);
          break;
        case 'token':
          h.onToken?.(data as { text: string });
          break;
        case 'card':
          h.onCard?.(data as Parameters<NonNullable<TurnEventHandlers['onCard']>>[0]);
          break;
        case 'done':
          h.onDone?.(data as Parameters<NonNullable<TurnEventHandlers['onDone']>>[0]);
          source.close();
          break;
        case 'error':
          h.onError?.(data as Parameters<NonNullable<TurnEventHandlers['onError']>>[0]);
          source.close();
          break;
      }
    };

    SSE_EVENT_TYPES.forEach((type) => source.addEventListener(type, listener as EventListener));
    return () => {
      SSE_EVENT_TYPES.forEach((type) =>
        source.removeEventListener(type, listener as EventListener),
      );
      source.close();
    };
  }, [eventsUrl]);
}
