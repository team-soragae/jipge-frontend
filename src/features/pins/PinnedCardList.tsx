import { Link } from 'react-router';
import { errorMessage } from '@/api/client';
import { CardRenderer } from '@/components/cards/CardRenderer';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ROUTES } from '@/constants/screens';
import { pinToComponent } from './pinsApi';
import { usePins } from './usePins';

/**
 * 핀한 카드 목록(회원 전용). 대화창 오른쪽 영역과 마이페이지(S11)에서 같이 쓴다.
 * 카드마다 원래 대화로 이동(REQ-009)과 핀 해제(REQ-017)를 둔다.
 */
export function PinnedCardList() {
  const { query, pins, unpin } = usePins(true);

  if (query.isPending)
    return <p className="mt-0 mb-4 text-[13px] text-mute">핀한 카드를 불러오고 있어요.</p>;
  if (query.isError) {
    return (
      <div role="alert" className="mb-4 rounded-2xl bg-sand px-4 py-3 text-sm">
        <p className="m-0 mb-2 font-semibold text-bad">{errorMessage(query.error)}</p>
        <Button onClick={() => void query.refetch()}>다시 불러오기</Button>
      </div>
    );
  }
  if (!pins.length) return <EmptyState>핀한 카드가 없어요</EmptyState>;

  return (
    <>
      {unpin.isError && (
        <p role="alert" className="mt-0 mb-2 text-sm font-semibold text-bad">
          {errorMessage(unpin.error)}
        </p>
      )}
      {pins.map((p) => (
        <CardRenderer
          key={p.pinId}
          component={pinToComponent(p)}
          actions={
            <span className="ml-auto inline-flex items-center gap-3 text-xs">
              <Link
                to={`${ROUTES.chat}/${encodeURIComponent(p.conversationId)}`}
                className="font-semibold text-coral-ink"
              >
                대화로 가기
              </Link>
              <Button
                variant="link"
                className="min-h-0 py-0 text-xs text-mute"
                disabled={unpin.isPending}
                onClick={() => unpin.mutate(p.pinId)}
              >
                핀 해제
              </Button>
            </span>
          }
        />
      ))}
    </>
  );
}
