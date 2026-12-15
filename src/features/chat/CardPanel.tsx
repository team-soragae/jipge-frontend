import type { UiComponent } from '@/features/chat/types';
import { CardRenderer } from '@/components/cards/CardRenderer';
import { EmptyState } from '@/components/ui/EmptyState';

interface CardPanelProps {
  cards: UiComponent[];
  pinnedCards: UiComponent[];
  isMember: boolean;
}

/** S03 오른쪽: 대화 정리 카드 + 핀한 카드(REQ-014, REQ-017). */
export function CardPanel({ cards, pinnedCards, isMember }: CardPanelProps) {
  return (
    <aside
      className="min-h-0 overflow-y-auto border-l border-line px-4.5 py-4"
      aria-label="대화 정리 카드"
    >
      <h2 className="m-0 mb-2 text-sm font-bold text-mute">핀한 카드</h2>
      {isMember ? (
        pinnedCards.length ? (
          pinnedCards.map((c) => <CardRenderer key={c.componentId} component={c} />)
        ) : (
          <p className="mt-0 mb-4 text-[13px] text-mute">카드의 핀 버튼을 누르면 여기에 모여요.</p>
        )
      ) : (
        <p className="mt-0 mb-4 text-[13px] text-mute">로그인하면 카드를 핀 고정할 수 있어요.</p>
      )}

      <h2 className="m-0 mb-2 text-sm font-bold text-mute">이 대화의 카드</h2>
      {cards.length ? (
        cards.map((c) => <CardRenderer key={c.componentId} component={c} />)
      ) : (
        <EmptyState>
          대화를 하면 지역추천, 지원정책, 위험분석 결과가
          <br />
          여기에 카드로 정리돼요
        </EmptyState>
      )}
    </aside>
  );
}
