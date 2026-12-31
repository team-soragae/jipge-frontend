import { useEffect, useRef, type ReactNode } from 'react';
import { Icon } from './Icon';

interface SheetProps {
  /** left: 왼쪽에서 나오는 서랍, bottom: 아래에서 올라오는 시트 */
  side: 'left' | 'bottom';
  label: string;
  onClose: () => void;
  children: ReactNode;
}

/**
 * 좁은 화면에서 옆 칸(대화 목록·카드)을 띄우는 서랍·시트(디자인 시안 v10 채팅 폰).
 * 바깥을 누르거나 Esc를 누르면 닫힌다. 열리면 패널로 초점을 옮긴다.
 */
export function Sheet({ side, label, onClose, children }: SheetProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });

  useEffect(() => {
    panelRef.current?.focus();
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeRef.current();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  const panelClass =
    side === 'left'
      ? 'jg-in-left inset-y-0 left-0 w-[min(84vw,320px)] rounded-r-[22px] pt-3'
      : 'jg-in-up inset-x-0 bottom-0 h-[78dvh] rounded-t-[26px] pt-2.5';

  return (
    <>
      <div
        className="jg-fade fixed inset-0 z-40 bg-[rgb(5_25_32/0.35)]"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        className={`glass-strong fixed z-50 flex flex-col text-ink shadow-[0_-20px_40px_rgb(0_30_40/0.18)] focus:outline-none ${panelClass}`}
      >
        <div className="flex items-center justify-between px-4 pb-1">
          {side === 'bottom' ? (
            <span className="mx-auto h-[5px] w-[42px] rounded-full bg-mute/40" />
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label={`${label} 닫기`}
            className="grid size-9 place-items-center rounded-xl text-mute hover:text-ink"
          >
            <Icon name="close" />
          </button>
        </div>
        <div className="min-h-0 flex-1">{children}</div>
      </div>
    </>
  );
}
