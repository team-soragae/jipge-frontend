/** 카드 유형(테이블 정의서 Enum, 최종 목록은 Agent 인터페이스 명세 #2). */
export type CardType =
  | 'ConditionInputCard'
  | 'PolicyInputCard'
  | 'ProfileSaveConfirmCard'
  | 'RiskReviewCard'
  | 'RegionRecommendationCard'
  | 'PolicyResultCard'
  | 'NoticeListCard'
  | 'WhatIfResultCard'
  | 'HousingCostCompareCard'
  | 'RiskReportCard';

/** SSE card 이벤트 data, 대화 기록의 components[] 한 건. */
export interface UiComponent {
  componentId: string;
  type: CardType;
  resultId: string | null;
  schemaVersion: number;
  props: Record<string, unknown>;
  fallbackText?: string;
  supersedes?: string | null;
  status?: 'ACTIVE' | 'SUPERSEDED';
}

export interface ChatMessage {
  id: string;
  role: 'USER' | 'ASSISTANT';
  content: string;
  status: 'COMPLETE' | 'PARTIAL';
  components: UiComponent[];
  /** 화면 전용: 답변을 받는 중 보여 줄 SSE status 문구 */
  progressText?: string;
  /** 화면 전용: 턴 실패 시 보여 줄 오류 문구(SSE error.detail 또는 HTTP 오류 detail) */
  errorText?: string;
}

export interface ConversationSummary {
  id: string;
  title: string | null;
  lastMessageAt: string;
}

/** 거래 유형(상태 설계서 3.2 conditions.housing.rentTypes, REQ-029). 지금 사는 집의 lease.tenureType과는 다른 값이다. */
export type RentType = 'JEONSE' | 'MONTHLY';
