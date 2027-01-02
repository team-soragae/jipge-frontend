import type { ReactNode } from 'react';

interface PageContainerProps {
  children: ReactNode;
  /** 패널 위쪽 제목 줄에 놓는 화면 제목. 없으면 제목 줄 없이 패널만 그린다. */
  title?: string;
  description?: string;
  /** 제목 줄 오른쪽 버튼(예: 로그아웃) */
  actions?: ReactNode;
}

/**
 * 탭 화면 공통 틀. 채팅 화면과 같은 톤으로 둥근 유리 패널 안에 제목 줄과 스크롤 영역을 둔다(내용 최대 폭 1040px).
 */
export function PageContainer({ children, title, description, actions }: PageContainerProps) {
  return (
    <div className="h-full p-[clamp(8px,1.2vw,14px)]">
      <section className="glass flex h-full min-h-0 flex-col overflow-hidden rounded-[22px]">
        {title && (
          <div className="flex flex-none flex-wrap items-center gap-x-3 gap-y-2 border-b border-glass-line px-4 py-3 md:px-6">
            <div className="min-w-0 flex-1">
              <h1 className="m-0 text-[17px] leading-snug font-extrabold tracking-tight md:text-lg">
                {title}
              </h1>
              {description && (
                <p className="m-0 mt-0.5 text-[13px] text-mute md:text-sm">{description}</p>
              )}
            </div>
            {actions}
          </div>
        )}
        <div className="min-h-0 flex-1 overflow-y-auto px-[clamp(14px,3vw,32px)] pt-6 pb-16">
          <div className="mx-auto max-w-[1040px]">{children}</div>
        </div>
      </section>
    </div>
  );
}
