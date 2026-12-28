import { http } from '@/api/client';
import type { CardType, UiComponent } from '@/features/chat/types';

/** GET /api/v1/me/pins 항목(API 명세서 v2.1 · 대화·결과·핀). 최근에 고정한 순이다. */
export interface Pin {
  pinId: number;
  componentId: string;
  /** 카드가 있는 대화. 카드를 고르면 이 대화로 이동한다(REQ-009). */
  conversationId: string;
  type: CardType;
  props: Record<string, unknown>;
  pinnedAt: string;
}

export const PINS_QUERY_KEY = ['pins'] as const;

/** 내가 고정한 카드 목록(회원 전용). */
export async function fetchPins(): Promise<Pin[]> {
  const { data } = await http.get<Pin[]>('/api/v1/me/pins');
  return data;
}

/** 카드를 핀으로 고정한다(201). 이미 고정한 카드면 서버가 그 핀을 돌려준다. */
export async function pinCard(componentId: string): Promise<{ pinId: number }> {
  const { data } = await http.post<{ pinId: number }>('/api/v1/me/pins', { componentId });
  return data;
}

/** 핀을 해제한다(204). */
export async function unpinCard(pinId: number): Promise<void> {
  await http.delete(`/api/v1/me/pins/${pinId}`);
}

/**
 * 핀 목록 항목을 카드 렌더러가 쓰는 형식으로 바꾼다.
 * 핀 목록에는 schemaVersion·fallbackText가 없어 schemaVersion 1로 본다.
 * props 형식이 맞지 않으면 CardRenderer가 기본 카드로 보여 준다.
 */
export function pinToComponent(pin: Pin): UiComponent {
  return {
    componentId: pin.componentId,
    type: pin.type,
    resultId: null,
    schemaVersion: 1,
    props: pin.props,
  };
}
