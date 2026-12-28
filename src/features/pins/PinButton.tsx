import { useState } from 'react';
import { Link, useLocation } from 'react-router';
import { errorMessage } from '@/api/client';
import { Button } from '@/components/ui/Button';
import { ROUTES } from '@/constants/screens';
import { usePins } from './usePins';

interface PinButtonProps {
  componentId: string;
  isMember: boolean;
  /** 턴이 끝나(done) 카드가 저장된 뒤에만 true(화면설계서 4.4.5, Agent 인터페이스 명세 4.3). */
  canPin: boolean;
}

/** 카드의 핀 고정·해제 버튼. 비회원이 누르면 로그인 안내를 보여 준다(REQ-017, NFR-002). */
export function PinButton({ componentId, isMember, canPin }: PinButtonProps) {
  const location = useLocation();
  const { pinIdOf, pin, unpin } = usePins(isMember);
  const [isGuestNotice, setIsGuestNotice] = useState(false);
  const pinId = pinIdOf(componentId);
  const isPending = pin.isPending || unpin.isPending;
  const error = pin.error ?? unpin.error;

  const handleClick = () => {
    if (!isMember) {
      setIsGuestNotice(true);
      return;
    }
    if (pinId === null) pin.mutate(componentId);
    else unpin.mutate(pinId);
  };

  return (
    <span className="ml-auto inline-flex flex-col items-end">
      <Button
        variant="link"
        className="min-h-0 py-0 text-xs"
        onClick={handleClick}
        disabled={(isMember && !canPin) || isPending}
        aria-pressed={pinId !== null}
      >
        {pinId === null ? '핀 고정' : '핀 해제'}
      </Button>
      {isGuestNotice && (
        <span role="alert" className="text-xs text-mute">
          로그인 후 이용할 수 있습니다.{' '}
          <Link
            to={`${ROUTES.login}?returnTo=${encodeURIComponent(location.pathname + location.search)}`}
            className="font-semibold text-coral-ink"
          >
            로그인
          </Link>
        </span>
      )}
      {error && (
        <span role="alert" className="text-xs text-bad">
          {errorMessage(error)}
        </span>
      )}
    </span>
  );
}
