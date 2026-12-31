import { useEffect, useRef } from 'react';

/** 한 번에 남겨 두는 물결 수. 빠르게 연타해도 이 이상 쌓이지 않는다. */
const MAX_RIPPLES = 8;

/**
 * 마우스로 누르거나 손가락으로 터치한 자리에 주황 물결을 그린다(화면 전체).
 * 화면 위에 덮인 투명 층에 그리므로 클릭을 가로채지 않는다. "동작 줄이기" 설정이면 그리지 않는다.
 */
export function ClickRipple() {
  const layerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handlePointerDown = (e: PointerEvent) => {
      const layer = layerRef.current;
      // 주 버튼(왼쪽 클릭·터치·펜)만. 오른쪽 클릭이나 두 번째 손가락은 뺀다.
      if (!layer || !e.isPrimary || e.button !== 0 || reduceMotion.matches) return;
      const ripple = document.createElement('span');
      ripple.className = 'jg-ripple';
      ripple.style.left = `${e.clientX}px`;
      ripple.style.top = `${e.clientY}px`;
      ripple.addEventListener('animationend', () => ripple.remove(), { once: true });
      layer.append(ripple);
      while (layer.childElementCount > MAX_RIPPLES) layer.firstElementChild?.remove();
    };
    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    return () => window.removeEventListener('pointerdown', handlePointerDown);
  }, []);

  return (
    <div
      ref={layerRef}
      className="pointer-events-none fixed inset-0 z-[100] overflow-hidden"
      aria-hidden="true"
    />
  );
}
