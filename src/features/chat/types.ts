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
  /** 이 카드 때문에 이전 조건 카드가 되는 componentId 목록(Agent 인터페이스 명세 6.1) */
  supersedes?: string[] | null;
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
  /** 화면 전용: retryable 오류일 때 "다시 시도" 방법. 없으면 버튼을 그리지 않는다. */
  retry?: RetryPlan;
}

/**
 * 실패한 턴을 다시 시도하는 방법(화면설계서 4.4.3, NFR-029).
 * - send: 턴을 다시 보낸다. 접수 전 실패면 같은 clientMessageId(서버가 중복을 막는다), 턴이 실패했으면 새 id.
 * - resubscribe: 연결만 끊겼다. 같은 eventsUrl을 다시 구독한다(Last-Event-ID 재생).
 */
export type RetryPlan =
  | { kind: 'send'; clientMessageId: string; buildInput: (stateVersion: number) => TurnInput }
  | { kind: 'resubscribe'; eventsUrl: string };

export interface ConversationSummary {
  id: string;
  title: string | null;
  lastMessageAt: string;
}

/** 거래 유형(상태 설계서 3.2 conditions.housing.rentTypes, REQ-029). 지금 사는 집의 lease.tenureType과는 다른 값이다. */
export type RentType = 'JEONSE' | 'MONTHLY';

/** 주택 유형(jipge-ai housing_recommend_regions 4절 building_types, conditions.housing.buildingTypes). */
export type BuildingType = 'APT' | 'ROW_HOUSE' | 'OFFICETEL' | 'DETACHED';

/** 전용면적 구간(같은 명세 4절 area_bands, conditions.housing.areaBands). */
export type AreaBand = 'UNDER_20' | 'A20_40' | 'A40_60' | 'OVER_60';

/**
 * 새 대화 시작 카드가 보내는 conditions(상태 설계서 3.1, camelCase).
 * 카드에 있는 항목만 담는다. 비운 값은 null이고 빈 목록 []은 보내지 않는다(3.2).
 * work·commute·preferences는 카드에 없어서 보내지 않는다.
 */
export interface StartConditions {
  region: { sigunguCodes: string[] | null };
  budget: {
    depositMaxKrw: number | null;
    monthlyRentMaxKrw: number | null;
    maintenanceFeeMaxKrw: number | null;
  };
  housing: {
    rentTypes: RentType[] | null;
    buildingTypes: BuildingType[] | null;
    areaBands: AreaBand[] | null;
  };
}

/** POST …/turns의 input(Agent 인터페이스 명세 3.2). action은 다음 단계에서 쓴다. */
export type TurnInput =
  | { type: 'message'; text: string }
  | { type: 'onboarding'; conditions: StartConditions; expectedStateVersion: number };
