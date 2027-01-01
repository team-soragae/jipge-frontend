import type { ReactNode } from 'react';
import type { CardType, UiComponent } from '@/features/chat/types';
import {
  asHousingCostProps,
  asNoticeProps,
  asPolicyProps,
  asRegionProps,
  asRiskReportProps,
  asWhatIfProps,
} from './cardProps';
import { CardErrorBoundary } from './CardErrorBoundary';
import { HousingCostCompareCard } from './HousingCostCompareCard';
import { NoticeListCard } from './NoticeListCard';
import { PolicyResultCard } from './PolicyResultCard';
import { RegionRecommendationCard } from './RegionRecommendationCard';
import { RiskReviewCard } from '@/features/risk/RiskReviewCard';
import { RiskReportCard } from './RiskReportCard';
import { WhatIfResultCard } from './WhatIfResultCard';

/**
 * 등록된 카드 유형만 렌더링한다(REQ-014, D-34).
 * - 결과 카드는 props(Tool 결과)를 그대로 쓰고, LLM 설명을 파싱해 수치를 만들지 않는다(NFR-014).
 * - 서버 문자열을 HTML로 실행하지 않는다.
 * - registry 키는 type + schemaVersion. 모르는 조합이나 형식이 맞지 않는 props는 fallbackText만 보여 준다
 *   (Agent 인터페이스 명세 6.2).
 * - 형식 검사를 통과했어도 카드가 그리다 오류를 내면 CardErrorBoundary가 그 카드만 안내 문구로 바꾼다.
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

/** 카드 본문. 등록된 type·schemaVersion이고 props 형식이 맞을 때만 전용 카드를 그린다. 아니면 null. */
function renderBody(
  { type, schemaVersion, props, componentId }: UiComponent,
  siblings: UiComponent[],
): ReactNode {
  if (schemaVersion !== 1) return null;
  switch (type) {
    case 'RiskReviewCard':
      // props에는 등기부 값이 없다. 같은 메시지에 결과 카드가 있으면 읽기 전용(화면설계서 4.5).
      return (
        <RiskReviewCard
          componentId={componentId}
          isReadOnly={siblings.some((c) => c.type === 'RiskReportCard')}
        />
      );
    case 'RegionRecommendationCard': {
      const p = asRegionProps(props);
      return p && <RegionRecommendationCard props={p} />;
    }
    case 'PolicyResultCard': {
      const p = asPolicyProps(props);
      return p && <PolicyResultCard props={p} />;
    }
    case 'NoticeListCard': {
      const p = asNoticeProps(props);
      return p && <NoticeListCard props={p} />;
    }
    case 'WhatIfResultCard': {
      const p = asWhatIfProps(props);
      return p && <WhatIfResultCard props={p} />;
    }
    case 'HousingCostCompareCard': {
      const p = asHousingCostProps(props);
      return p && <HousingCostCompareCard props={p} />;
    }
    case 'RiskReportCard': {
      const p = asRiskReportProps(props);
      return p && <RiskReportCard props={p} />;
    }
    default:
      return null;
  }
}

/**
 * 결과 카드 한 장. 전용 카드가 없는 유형(입력 카드 등)과 모르는 유형은
 * 버리지 않고 기본 카드에 fallbackText만 보여 준다(Agent 인터페이스 명세 6.2).
 * supersedes로 대상이 된 카드(SUPERSEDED)에는 "이전 조건 기준"을 붙인다(REQ-023, D-35).
 */
export function CardRenderer({
  component,
  siblings = [],
  actions,
}: {
  component: UiComponent;
  /** 같은 AI 메시지의 카드들. 위험분석 입력 카드가 결과 카드 유무를 본다. */
  siblings?: UiComponent[];
  /** 카드 머리줄 오른쪽 버튼(핀 등). 없으면 그리지 않는다. */
  actions?: ReactNode;
}) {
  const body = renderBody(component, siblings);
  const label = isKnownType(component.type) ? CARD_LABEL[component.type] : '결과';
  const isSuperseded = component.status === 'SUPERSEDED';

  return (
    <article
      className={`jg-selectable mb-3.5 rounded-2xl border border-line bg-surface px-4 py-3.5 ${isSuperseded ? 'opacity-70' : ''}`}
    >
      <div className="mb-1.5 flex items-center gap-2">
        <span className="rounded-full bg-sea-soft px-2 py-0.5 text-xs font-bold text-sea">
          {label}
        </span>
        {isSuperseded && (
          <span className="rounded-full bg-sand px-2 py-0.5 text-xs font-bold text-mute">
            이전 조건 기준
          </span>
        )}
        {actions}
      </div>
      {body ? (
        // props 형식이 달라 카드가 오류를 내도 이 카드 자리만 안내 문구로 바꾼다(화면 전체가 꺼지지 않게).
        <CardErrorBoundary
          key={component.componentId}
          fallback={
            <p className="m-0 text-sm text-mute">
              {component.fallbackText ?? '결과를 표시하지 못했어요.'}
            </p>
          }
        >
          {body}
        </CardErrorBoundary>
      ) : (
        <p className="m-0 text-sm text-mute">
          {component.fallbackText ?? '카드 내용을 준비하고 있어요.'}
        </p>
      )}
    </article>
  );
}
