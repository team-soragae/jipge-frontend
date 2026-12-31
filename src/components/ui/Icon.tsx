const PATHS = {
  menu: 'M4 7h16M4 12h16M4 17h16',
  close: 'M6 6l12 12M18 6 6 18',
  plus: 'M12 5v14M5 12h14',
  send: 'M5 12h14M13 6l6 6-6 6',
  list: 'M8 7h12M8 12h12M8 17h12M4 7h.01M4 12h.01M4 17h.01',
  cards: 'M4 6h12v12H4zM8 3h12v12',
  copy: 'M9 9h11v11H9zM5 15H4V4h11v1',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  down: 'M12 5v14M6 13l6 6 6-6',
  /** 낮바다: 수평선 위 반쪽 해 */
  sunrise:
    'M3 19h18M7 19a5 5 0 0 1 10 0M12 6.5v3M5.6 10.6l1.8 1.8M18.4 10.6l-1.8 1.8M2.5 15.5h2M19.5 15.5h2',
  /** 크림: 해 */
  sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
  /** 밤바다: 달 */
  moon: 'M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z',
} as const;

export type IconName = keyof typeof PATHS;

/** 선 아이콘(20px). 글자 색을 따른다. */
export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}

/** 유리 바탕의 네모 아이콘 버튼 클래스(42px). */
export const ICON_BUTTON_CLASS =
  'relative grid size-[42px] flex-none place-items-center rounded-[14px] border border-glass-line bg-glass text-ink hover:bg-glass-2 disabled:opacity-40';
