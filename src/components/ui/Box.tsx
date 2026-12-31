import type { HTMLAttributes } from 'react';

interface BoxProps extends HTMLAttributes<HTMLDivElement> {
  tone?: 'plain' | 'sand';
}

export function Box({ tone = 'plain', className = '', ...rest }: BoxProps) {
  const toneClass = tone === 'sand' ? 'border-transparent bg-sand' : 'border-line bg-surface';
  return <div className={`rounded-2xl border p-5 ${toneClass} ${className}`} {...rest} />;
}
