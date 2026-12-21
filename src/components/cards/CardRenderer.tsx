import type { CardType, UiComponent } from '@/features/chat/types';

/**
 * 등록된 카드 유형만 렌더링한다(REQ-014, D-34).
 * - 결과 카드는 props(Tool 결과)를 그대로 쓰고, LLM 설명을 파싱해 수치를 만들지 않는다(NFR-014).
 * - 서버 문자열을 HTML로 실행하지 않는다.
 * - 카드별 스키마는 Agent 인터페이스 명세(#2)가 확정되면 각 컴포넌트로 교체한다.
 */
const CARD_LABEL: Record<CardType, string> = {
  ConditionInputCard: '조건 입력',
  PolicyInputCard: '판정 정보 입력',
  ProfileSaveConfirmCard: '프로필 저장 확인',
  RiskReviewCard: '등기부 추출값 확인',
  RegionRecommendationCard: '지역 추천',
  PolicyResultCard: '지원정책 판정',
  NoticeListCard: '공공임대 공고',
  WhatIfResultCard: 'What-if 재판정',
  HousingCostCompareCard: '지원 전후 주거비',
  RiskReportCard: '위험분석 보고서',
};

const isKnownType = (type: string): type is CardType => type in CARD_LABEL;

/**
 * M1: 카드 유형별 컴포넌트가 아직 없어 모든 카드를 fallbackText로 보여 준다.
 * 모르는 유형도 버리지 않고 기본 카드에 fallbackText만 보여 준다(Agent 인터페이스 명세 6.2).
 */
export function CardRenderer({ component }: { component: UiComponent }) {
  const label = isKnownType(component.type) ? CARD_LABEL[component.type] : '결과';
  const isSuperseded = component.status === 'SUPERSEDED';

  return (
    <article className="mb-3.5 rounded-2xl border border-line bg-white px-4 py-3.5">
      <div className="mb-1.5 flex items-center gap-2">
        <span className="rounded-full bg-sea-soft px-2 py-0.5 text-xs font-bold text-sea">
          {label}
        </span>
        {isSuperseded && (
          <span className="rounded-full bg-sand px-2 py-0.5 text-xs font-bold text-mute">
            이전 조건 기준
          </span>
        )}
      </div>
      <p className="m-0 text-sm text-mute">
        {component.fallbackText ?? '카드 내용을 준비하고 있어요.'}
      </p>
    </article>
  );
}
