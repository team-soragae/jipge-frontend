import { Link, useLocation } from 'react-router';
import type { UiComponent } from '@/features/chat/types';
import { CardRenderer } from '@/components/cards/CardRenderer';
import { EmptyState } from '@/components/ui/EmptyState';
import { ROUTES } from '@/constants/screens';
import { PinButton } from '@/features/pins/PinButton';
import { PinnedCardList } from '@/features/pins/PinnedCardList';

interface CardPanelProps {
  cards: UiComponent[];
  isMember: boolean;
  /** 턴이 끝나(done) 카드가 저장된 뒤에만 핀 버튼을 켠다(화면설계서 4.4.5). */
  canPin: boolean;
}

/** S03 오른쪽: 핀한 카드 + 이 대화의 카드(REQ-014, REQ-017, 화면설계서 4.4.5). */
export function CardPanel({ cards, isMember, canPin }: CardPanelProps) {
  const location = useLocation();
  return (
    <aside
      className="min-h-0 overflow-y-auto border-l border-line px-4.5 py-4"
      aria-label="대화 정리 카드"
    >
      <h2 className="m-0 mb-2 text-sm font-bold text-mute">핀한 카드</h2>
      {isMember ? (
        <PinnedCardList />
      ) : (
        <p className="mt-0 mb-4 text-[13px] text-mute">
          로그인 후 이용할 수 있습니다.{' '}
          <Link
            to={`${ROUTES.login}?returnTo=${encodeURIComponent(location.pathname + location.search)}`}
            className="font-semibold text-coral-ink"
          >
            로그인
          </Link>
        </p>
      )}

      <h2 className="mt-4 mb-2 text-sm font-bold text-mute">이 대화의 카드</h2>
      {cards.length ? (
        cards.map((c) => (
          <CardRenderer
            key={c.componentId}
            component={c}
            actions={<PinButton componentId={c.componentId} isMember={isMember} canPin={canPin} />}
          />
        ))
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
