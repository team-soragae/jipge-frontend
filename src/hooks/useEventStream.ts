import { useEffect, useRef } from 'react';
import type { UiComponent } from '@/features/chat/types';

/** SSE 이벤트 5종(D-34, API 명세서 v2.0). 채팅 턴과 탭 실행이 같은 형식을 쓴다. */
export type StatusPhase = 'STARTED' | 'PLANNING' | 'TOOL_RUNNING' | 'WRITING';

export interface StreamStatus {
  phase: StatusPhase;
  message: string;
}

export interface StreamError {
  code: string;
  detail: string;
  retryable: boolean;
  partial: boolean;
}

/**
 * TDone은 done 이벤트 data다.
 * - 채팅 턴: `{ assistantMessageId, stateVersion }`
 * - 탭 실행: `{ resultId }`
 */
export interface EventStreamHandlers<TDone> {
  onStatus?: (data: StreamStatus) => void;
  onToken?: (data: { text: string }) => void;
  onCard?: (data: UiComponent) => void;
  onDone?: (data: TDone) => void;
  onError?: (data: StreamError) => void;
}

export const SSE_EVENT_TYPES = ['status', 'token', 'card', 'done', 'error'] as const;

/** 연결이 아주 끊겼을 때(재연결 포기) 화면에 보여 줄 오류. 서버 이벤트가 아니라 화면 전용 값이다. */
export const SSE_DISCONNECTED: StreamError = {
  code: 'SSE_DISCONNECTED',
  detail: '답변을 가져오지 못했습니다. 잠시 후 다시 시도해주세요.',
  retryable: true,
  partial: false,
};

/**
 * SSE 구독. url이 null이면 연결하지 않는다.
 * - 브라우저 EventSource가 끊기면 Last-Event-ID를 붙여 스스로 다시 연결한다(NFR-028).
 * - 같은 이벤트 id는 한 번만 반영한다(재연결 중복 방지).
 * - done·error를 받거나 컴포넌트가 사라지면 연결을 닫는다.
 * - handlers는 렌더마다 최신 값을 쓴다(ref). 연결은 url이 바뀔 때만 다시 만든다.
 */
export function useEventStream<TDone>(url: string | null, handlers: EventStreamHandlers<TDone>) {
  const handlersRef = useRef(handlers);
  useEffect(() => {
    handlersRef.current = handlers;
  });

  useEffect(() => {
    if (!url) return;
    const source = new EventSource(url, { withCredentials: true });
    const seen = new Set<string>();

    const listener = (event: MessageEvent<string>) => {
      // 서버가 보낸 error 이벤트가 아니라 브라우저의 연결 오류다(data 없음).
      // 연결 중이면 브라우저가 Last-Event-ID로 다시 붙으니 기다리고,
      // 다시 붙지 않고 닫혔으면(404 등) 화면이 멈추지 않게 오류로 끝낸다.
      if (typeof event.data !== 'string') {
        if (source.readyState === EventSource.CLOSED)
          handlersRef.current.onError?.(SSE_DISCONNECTED);
        return;
      }
      if (event.lastEventId) {
        if (seen.has(event.lastEventId)) return;
        seen.add(event.lastEventId);
      }
      const data: unknown = JSON.parse(event.data);
      const h = handlersRef.current;
      switch (event.type) {
        case 'status':
          h.onStatus?.(data as StreamStatus);
          break;
        case 'token':
          h.onToken?.(data as { text: string });
          break;
        case 'card':
          h.onCard?.(data as UiComponent);
          break;
        case 'done':
          source.close();
          h.onDone?.(data as TDone);
          break;
        case 'error':
          source.close();
          h.onError?.(data as StreamError);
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
  }, [url]);
}
