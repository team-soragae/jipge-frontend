import { http } from '@/api/client';
import type { ChatMessage, TurnInput, UiComponent } from './types';

/** POST /api/v1/conversations 응답(API 명세서 v2.0 · 대화). */
export interface ConversationCreated {
  conversationId: string;
  state: Record<string, unknown>;
  stateVersion: number;
}

/** POST /ai/v1/conversations/{id}/turns 응답(202). */
export interface TurnAccepted {
  turnId: string;
  eventsUrl: string;
}

/** 새 대화를 만든다(Spring). M1에서는 회원만 된다(비회원 대화는 backend #12). */
export async function createConversation(): Promise<ConversationCreated> {
  const { data } = await http.post<ConversationCreated>('/api/v1/conversations');
  return data;
}

/**
 * 질문 한 건(또는 새 대화 시작 카드 제출)을 턴으로 접수한다(FastAPI, 202).
 * 같은 clientMessageId로 다시 보내면 새 턴을 만들지 않는다(NFR-029).
 * onboarding은 expectedStateVersion이 다르면 409 STATE_VERSION_CONFLICT(Agent 인터페이스 명세 3.1).
 */
export async function createTurn(
  conversationId: string,
  clientMessageId: string,
  input: TurnInput,
): Promise<TurnAccepted> {
  const { data } = await http.post<TurnAccepted>(
    `/ai/v1/conversations/${encodeURIComponent(conversationId)}/turns`,
    { clientMessageId, input },
  );
  return data;
}

/** GET /api/v1/conversations/{id}/messages의 메시지 한 건. seq는 이전 기록을 이어 읽을 때 before로 쓴다. */
export interface MessageItem {
  id: string;
  seq: number;
  role: ChatMessage['role'];
  content: string;
  status: ChatMessage['status'];
  components: UiComponent[];
}

/** 대화 기록 응답. messages는 오래된 것부터 온다. */
export interface MessagesResponse {
  messages: MessageItem[];
  hasMore: boolean;
}

/**
 * 대화 기록을 읽는다(Spring, 회원 전용).
 * size는 1~100이고, 비우면 서버 기본값을 쓴다. before(seq)를 주면 그보다 오래된 기록을 읽는다.
 */
export async function fetchMessages(
  conversationId: string,
  params: { size?: number; before?: number } = {},
): Promise<MessagesResponse> {
  const { data } = await http.get<MessagesResponse>(
    `/api/v1/conversations/${encodeURIComponent(conversationId)}/messages`,
    { params },
  );
  return data;
}
