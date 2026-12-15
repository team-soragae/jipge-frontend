import type { UiComponent } from '@/features/chat/types';

/** SSE 이벤트 5종(D-34, API 명세서 v2.0). */
export type StatusPhase = 'STARTED' | 'PLANNING' | 'TOOL_RUNNING' | 'WRITING';

export interface TurnEventHandlers {
  onStatus?: (data: { phase: StatusPhase; message: string }) => void;
  onToken?: (data: { text: string }) => void;
  onCard?: (data: UiComponent) => void;
  onDone?: (data: { assistantMessageId: string; stateVersion: number }) => void;
  onError?: (data: { code: string; detail: string; retryable: boolean; partial: boolean }) => void;
}

export const SSE_EVENT_TYPES = ['status', 'token', 'card', 'done', 'error'] as const;
