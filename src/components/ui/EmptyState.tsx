import type { ReactNode } from 'react';

export function EmptyState({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-2xl border-[1.5px] border-dashed border-line px-4 py-7 text-center text-sm text-mute">
      {children}
    </div>
  );
}
