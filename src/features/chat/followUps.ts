import type { CardType, ChatMessage } from '@/features/chat/types';

/**
 * 후속 질문 칩 문구. 마지막 AI 답변의 마지막 카드 유형으로 고른다(LLM이 만든 문구가 아니라 화면 고정 문구).
 * 입력 카드(조건·정책 입력, 프로필 저장 확인)는 카드에 답하는 것이 먼저라 칩을 띄우지 않는다.
 * 문구 초안: 용현 확인 전. 바꿀 때는 이 표만 고친다.
 */
const BY_CARD: Partial<Record<CardType, string[]>> = {
  RegionRecommendationCard: [
    '이 동네 전세·월세 비교해 줘',
    '출퇴근이 더 짧은 곳은?',
    '이 동네에서 받을 수 있는 지원도 알려 줘',
  ],
  PolicyResultCard: [
    '신청은 어떻게 해?',
    '조건이 바뀌면 받을 수 있어?',
    '이 조건에 맞는 공고 찾아 줘',
  ],
  NoticeListCard: ['이 공고 신청 자격 알려 줘', '다른 구 공고도 찾아 줘'],
  HousingCostCompareCard: ['보증금을 낮추면 어떻게 돼?', '관리비까지 합쳐서 비교해 줘'],
  RiskReviewCard: ['계약 전에 뭘 더 확인해야 해?', '등기부에서 꼭 봐야 할 곳 알려 줘'],
  RiskReportCard: ['계약 전에 뭘 더 확인해야 해?', '등기부에서 꼭 봐야 할 곳 알려 줘'],
  // AI가 가정으로 바꿀 수 있는 조건(월 소득·주택 보유·사는 구·보증금·월세)과 값을 넣어야 판정한다(jipge-ai#173).
  // 가정 소득은 카드에 표시하지 않는 정책이라 소득 금액 예시는 쓰지 않는다.
  WhatIfResultCard: [
    '월세가 60만원이 되면 지원돼?',
    '보증금이 5천만원이면 어때?',
    '마포구에 살면 달라져?',
  ],
};

const NO_CARD = ['동네 추천해 줘', '받을 수 있는 지원정책 알려 줘', '등기부 위험분석 하고 싶어'];

/** 마지막 메시지가 끝까지 받은 AI 답변일 때만 칩 문구를 준다. 아니면 빈 배열. */
export function followUpsFor(messages: ChatMessage[]): string[] {
  const last = messages.at(-1);
  if (!last || last.role !== 'ASSISTANT' || last.status !== 'COMPLETE' || last.errorText) return [];
  const card = last.components.at(-1);
  if (!card) return last.content ? NO_CARD : [];
  return BY_CARD[card.type] ?? [];
}
