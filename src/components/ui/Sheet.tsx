import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Icon } from './Icon';

interface SheetProps {
  /** 열려 있는지. 닫을 때는 닫히는 애니메이션이 끝난 뒤에 화면에서 뺀다. */
  open: boolean;
  /** left: 왼쪽에서 나오는 서랍, bottom: 아래에서 올라오는 시트 */
  side: 'left' | 'bottom';
  label: string;
  onClose: () => void;
  /** false면 위쪽 닫기(X) 줄을 그리지 않는다. 내용 안에 닫기 버튼이 따로 있을 때(메뉴 서랍). */
  hasCloseButton?: boolean;
  children: ReactNode;
}

/** 닫히는 애니메이션 시간(index.css의 jg-out-left·jg-out-down·jg-fade-out과 맞춘다) */
const SHEET_EXIT_MS = 250;

/**
 * 좁은 화면에서 옆 칸(메뉴·카드)을 띄우는 서랍·시트(디자인 시안 v10 채팅 폰).
 * 바깥을 누르거나 Esc를 누르면 닫힌다. 열리면 패널로 초점을 옮긴다.
 * 열 때는 미끄러져 나오고, 닫을 때는 반대로 미끄러져 들어간 뒤 사라진다.
 */
export function Sheet({ open, ...rest }: SheetProps) {
  const [prevOpen, setPrevOpen] = useState(open);
  const [isLeaving, setIsLeaving] = useState(false);
  if (open !== prevOpen) {
    setPrevOpen(open);
    setIsLeaving(!open);
  }

  useEffect(() => {
    if (!isLeaving) return;
    const timer = window.setTimeout(() => setIsLeaving(false), SHEET_EXIT_MS);
    return () => window.clearTimeout(timer);
  }, [isLeaving]);

  if (!open && !isLeaving) return null;
  return <SheetPanel {...rest} isLeaving={isLeaving} />;
}

function SheetPanel({
  side,
  label,
  onClose,
  hasCloseButton = true,
  isLeaving,
  children,
}: Omit<SheetProps, 'open'> & { isLeaving: boolean }) {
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

  const motionClass = isLeaving
    ? `pointer-events-none ${side === 'left' ? 'jg-out-left' : 'jg-out-down'}`
    : side === 'left'
      ? 'jg-in-left'
      : 'jg-in-up';
  const panelClass =
    side === 'left'
      ? `inset-y-0 left-0 w-[min(84vw,320px)] rounded-r-[22px] ${hasCloseButton ? 'pt-3' : ''}`
      : 'inset-x-0 bottom-0 h-[78dvh] rounded-t-[26px] pt-2.5';

  return (
    <>
      <div
        className={`fixed inset-0 z-40 bg-[rgb(5_25_32/0.35)] ${isLeaving ? 'jg-fade-out pointer-events-none' : 'jg-fade'}`}
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        className={`glass-strong fixed z-50 flex flex-col text-ink shadow-[0_-20px_40px_rgb(0_30_40/0.18)] focus:outline-none ${motionClass} ${panelClass}`}
      >
        {hasCloseButton && (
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
        )}
        <div className="min-h-0 flex-1">{children}</div>
      </div>
    </>
  );
}
