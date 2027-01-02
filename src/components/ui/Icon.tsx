const PATHS = {
  menu: 'M4 7h16M4 12h16M4 17h16',
  close: 'M6 6l12 12M18 6 6 18',
  plus: 'M12 5v14M5 12h14',
  send: 'M5 12h14M13 6l6 6-6 6',
  list: 'M8 7h12M8 12h12M8 17h12M4 7h.01M4 12h.01M4 17h.01',
  /** 카드 보기(핀한 카드·대화 카드): 압정 */
  pin: 'M12 17v5M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z',
  copy: 'M9 9h11v11H9zM5 15H4V4h11v1',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  down: 'M12 5v14M6 13l6 6 6-6',
  /** 내려받기(화살표 + 받침) */
  download: 'M12 4v11M7 10l5 5 5-5M5 20h14',
  /** 사이드바 메뉴: 대화(말풍선), 지원정책(문서), 지역추천(위치), 위험분석(방패), 계정(사람), 사이드바 접기 */
  chat: 'M21 12a8 8 0 0 1-11.8 7L4 20l1.1-4.6A8 8 0 1 1 21 12z',
  policy: 'M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6',
  region:
    'M12 21s-6-5.3-6-10a6 6 0 0 1 12 0c0 4.7-6 10-6 10zM12 8.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z',
  risk: 'M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6zM9 12l2 2 4-4',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0',
  sidebar: 'M4 5h16v14H4zM9 5v14',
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
