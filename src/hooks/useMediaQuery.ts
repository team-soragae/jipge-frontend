import { useSyncExternalStore } from 'react';

/** 화면 폭 기준(Tailwind 기본값과 같다). */
export const MEDIA = {
  md: '(min-width: 768px)',
  lg: '(min-width: 1024px)',
  xl: '(min-width: 1280px)',
} as const;

/** CSS 미디어 쿼리가 맞는지 돌려주고, 창 크기가 바뀌면 다시 그린다. */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const list = window.matchMedia(query);
      list.addEventListener('change', onChange);
      return () => list.removeEventListener('change', onChange);
    },
    () => window.matchMedia(query).matches,
  );
}
