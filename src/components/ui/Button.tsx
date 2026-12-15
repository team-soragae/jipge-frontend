import type { ButtonHTMLAttributes } from 'react';

type Variant = 'default' | 'primary' | 'sea' | 'link';

const VARIANT_CLASS: Record<Variant, string> = {
  default: 'border border-line bg-white hover:border-mute',
  primary: 'border border-coral bg-coral text-white hover:brightness-95',
  sea: 'border border-sea bg-sea text-white hover:brightness-95',
  link: 'border-0 bg-transparent px-0 text-coral-ink',
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
}

export function Button({
  variant = 'default',
  className = '',
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex min-h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-[10px] px-3.5 py-2 font-semibold disabled:cursor-default disabled:opacity-40 ${VARIANT_CLASS[variant]} ${className}`}
      {...rest}
    />
  );
}
