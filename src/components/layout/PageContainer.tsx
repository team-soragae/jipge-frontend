import type { ReactNode } from 'react';

/** 탭 화면 공통 스크롤 영역(최대 폭 1040px). */
export function PageContainer({ children }: { children: ReactNode }) {
  return (
    <div className="h-full overflow-y-auto px-[max(4vw,16px)] pt-7 pb-16">
      <div className="mx-auto max-w-[1040px]">{children}</div>
    </div>
  );
}
