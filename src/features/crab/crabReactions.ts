import type { UiComponent } from '@/features/chat/types';
import type { CrabMood, CrabProp } from './crabEngine';

/** 소라게가 잠깐 하는 반응. id가 바뀌어야 다시 재생한다. */
export interface CrabReaction {
  id: number;
  mood: CrabMood;
  /** 이 시간(ms) 뒤에 기본 상태로 돌아간다. 0이면 then이 있을 때까지 유지한다. */
  ms: number;
  hold?: CrabProp | null;
  say?: string;
  /** 반응이 끝난 뒤 이어서 할 반응(예: 경고 → 껍데기에 숨기) */
  then?: Omit<CrabReaction, 'id' | 'then'>;
}

let seq = 0;
export const crabReaction = (r: Omit<CrabReaction, 'id'>): CrabReaction => ({ ...r, id: ++seq });

/**
 * 카드가 오면 하는 반응. 판정·수치는 말하지 않고 어떤 카드가 왔는지만 알린다(NFR-014).
 * 위험분석은 "안전"이라는 말을 쓰지 않는다(D-22).
 */
export function cardReaction(card: UiComponent): CrabReaction {
  const prop = (hold: CrabProp, say: string) => crabReaction({ mood: 'prop', ms: 3000, hold, say });
  switch (card.type) {
    case 'RegionRecommendationCard':
      return prop('P5', '이 동네들 어때?');
    case 'PolicyResultCard':
      return prop('P4', '지원정책 결과 나왔어!');
    case 'NoticeListCard':
      return prop('P3', '공고 찾아왔어!');
    case 'HousingCostCompareCard':
      return prop('P6', '주거비 비교해 봤어!');
    case 'RiskReviewCard':
      return prop('P2', '등기부 읽었어! 값을 확인해 줘');
    case 'WhatIfResultCard':
      return crabReaction({ mood: 'result', ms: 2600, say: '다시 따져 봤어!' });
    case 'RiskReportCard': {
      const level = card.props.overallLevel;
      if (level === 'SIGNAL')
        return crabReaction({
          mood: 'warn',
          ms: 1900,
          say: '잠깐! 꼭 확인할 게 있어',
          then: { mood: 'hide', ms: 3800 },
        });
      if (level === 'NO_SIGNAL') return prop('P7', '위험 신호는 안 보여');
      return prop('P1', '확인이 필요한 게 있어');
    }
    default:
      // 조건 입력·판정 정보 입력·프로필 저장 확인
      return crabReaction({ mood: 'wave', ms: 2600, say: '이것만 알려 줘!' });
  }
}
