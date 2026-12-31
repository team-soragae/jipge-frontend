/** 화면 모드 3종. 고른 값은 기억하고, 처음이면 기기가 다크 모드일 때 밤바다로 시작한다. */
export const THEMES = [
  { value: 'cream', label: '크림' },
  { value: 'day', label: '낮바다' },
  { value: 'night', label: '밤바다' },
] as const;

export type Theme = (typeof THEMES)[number]['value'];

const STORAGE_KEY = 'jipge-theme';
const isTheme = (v: unknown): v is Theme => THEMES.some((t) => t.value === v);

export function readTheme(): Theme {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (isTheme(saved)) return saved;
  } catch {
    // 저장소를 못 쓰면 기기 설정을 따른다
  }
  return matchMedia('(prefers-color-scheme: dark)').matches ? 'night' : 'cream';
}

/** 모드가 바뀌면 알릴 곳(헤더·폰 메뉴의 버튼이 같은 값을 보게 한다) */
const listeners = new Set<() => void>();

export function subscribeTheme(onChange: () => void) {
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
  };
}

/** 지금 화면에 적용된 모드 */
export function currentTheme(): Theme {
  const applied = document.documentElement.dataset.theme;
  return isTheme(applied) ? applied : readTheme();
}

export function applyTheme(theme: Theme, isSaved = false) {
  document.documentElement.dataset.theme = theme;
  listeners.forEach((notify) => notify());
  if (!isSaved) return;
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // 저장하지 못해도 이번 화면에는 적용된다
  }
}
