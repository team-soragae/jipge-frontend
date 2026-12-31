import type { ReactNode } from 'react';
import { Button } from './Button';

interface ConfirmBoxProps {
  children: ReactNode;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
  isPending?: boolean;
}

/** 되돌릴 수 없는 동작(삭제·철회·탈퇴) 전에 한 번 더 묻는 상자. */
export function ConfirmBox({
  children,
  confirmLabel,
  onConfirm,
  onCancel,
  isPending,
}: ConfirmBoxProps) {
  return (
    <div role="alertdialog" className="mt-2 rounded-xl border border-bad/40 bg-surface p-3 text-sm">
      <div className="mb-2.5">{children}</div>
      <div className="flex gap-2">
        <Button
          className="border-bad bg-bad text-on-coral hover:brightness-95"
          onClick={onConfirm}
          disabled={isPending}
        >
          {confirmLabel}
        </Button>
        <Button onClick={onCancel} disabled={isPending}>
          취소
        </Button>
      </div>
    </div>
  );
}
