import { useSyncExternalStore } from 'react';
import { Icon, type IconName } from '@/components/ui/Icon';
import { THEMES, applyTheme, currentTheme, subscribeTheme, type Theme } from './theme';

/** 모드별 아이콘: 가장 밝은 크림은 해, 낮바다는 반쪽 해, 밤바다는 달. */
const THEME_ICON: Record<Theme, IconName> = {
  cream: 'sun',
  day: 'sunrise',
  night: 'moon',
};

/** 헤더의 화면 모드 고르기(크림·낮바다·밤바다). 아이콘 버튼 3개, 이름은 툴팁과 화면 읽기로 알린다. */
export function ThemeSwitcher() {
  const theme = useSyncExternalStore(subscribeTheme, currentTheme);

  const handleSelect = (next: Theme) => applyTheme(next, true);

  return (
    <div
      role="radiogroup"
      aria-label="화면 모드"
      className="flex flex-none gap-0.5 rounded-xl border border-glass-line bg-glass p-0.5"
    >
      {THEMES.map((t) => {
        const isActive = theme === t.value;
        return (
          <button
            key={t.value}
            type="button"
            role="radio"
            aria-checked={isActive}
            aria-label={t.label}
            title={t.label}
            onClick={() => handleSelect(t.value)}
            className={`grid size-9 place-items-center rounded-[10px] border ${
              isActive
                ? 'border-line bg-surface text-ink shadow-sm'
                : 'border-transparent text-mute hover:text-ink'
            }`}
          >
            <Icon name={THEME_ICON[t.value]} size={18} />
          </button>
        );
      })}
    </div>
  );
}
