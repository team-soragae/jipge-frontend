import type { ReactNode } from 'react';

/** 개발 중 안내(서버 연결 전 등). 기능이 붙으면 지운다. */
export function DevNotice({ children }: { children: ReactNode }) {
  return (
    <p className="mb-4 rounded-lg bg-sea-soft px-3 py-2 text-[13px] leading-snug text-sea">
      {children}
    </p>
  );
}
