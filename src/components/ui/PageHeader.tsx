import type { ReactNode } from 'react';

interface PageHeaderProps {
  title: string;
  description?: string;
  actions?: ReactNode;
}

export function PageHeader({ title, description, actions }: PageHeaderProps) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="m-0 text-[clamp(28px,4vw,38px)] font-extrabold leading-tight tracking-tight">
          {title}
        </h1>
        {description && <p className="mt-1.5 text-mute">{description}</p>}
      </div>
      {actions}
    </div>
  );
}
