import { http } from '@/api/client';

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
 * 질문 한 건을 턴으로 접수한다(FastAPI, 202).
 * 같은 clientMessageId로 다시 보내면 새 턴을 만들지 않는다(NFR-029).
 */
export async function createTurn(
  conversationId: string,
  clientMessageId: string,
  text: string,
): Promise<TurnAccepted> {
  const { data } = await http.post<TurnAccepted>(
    `/ai/v1/conversations/${encodeURIComponent(conversationId)}/turns`,
    { clientMessageId, input: { type: 'message', text } },
  );
  return data;
}
