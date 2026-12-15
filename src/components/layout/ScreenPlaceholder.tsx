interface ScreenPlaceholderProps {
  screenId: string;
  title: string;
  description: string;
}

/** 화면 구현 전 자리 표시. 각 화면 작업 PR에서 실제 화면으로 바꾼다. */
export function ScreenPlaceholder({ screenId, title, description }: ScreenPlaceholderProps) {
  return (
    <div className="h-full overflow-y-auto px-[max(4vw,16px)] pt-7 pb-16">
      <div className="mx-auto max-w-[1040px]">
        <span className="rounded bg-ink px-2 py-0.5 text-xs font-bold text-white">{screenId}</span>
        <h1 className="mt-2 mb-1.5 text-3xl font-extrabold tracking-tight">{title}</h1>
        <p className="m-0 text-mute">{description}</p>
      </div>
    </div>
  );
}
