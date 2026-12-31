import { useEffect, useRef } from 'react';

/** 스크롤을 멈춘 뒤 표시줄이 사라지기까지(ms) */
const HIDE_DELAY_MS = 900;
/** 표시줄 최소 길이(px). 내용이 아주 길어도 이보다 짧아지지 않는다. */
const MIN_THUMB_PX = 32;
/** 스크롤 영역 위아래·오른쪽 여백(px) */
const EDGE_PX = 6;

/**
 * 기본 스크롤바를 숨긴 대신(index.css), 스크롤하는 동안에만 그 영역 오른쪽에 얼마나 내려왔는지 보여 주는 주황 표시줄.
 * 화면의 모든 세로 스크롤 영역에 하나를 같이 쓴다. 보여 주기만 하고 끌 수는 없다(휠·터치·키보드로 스크롤).
 */
export function ScrollIndicator() {
  const thumbRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let timer = 0;
    const handleScroll = (e: Event) => {
      const thumb = thumbRef.current;
      const el = e.target === document ? document.scrollingElement : e.target;
      if (!thumb || !(el instanceof HTMLElement)) return;
      const { scrollTop, scrollHeight, clientHeight } = el;
      // 가로로만 넘기는 영역(예시 질문 칩 줄)은 건너뛴다.
      if (scrollHeight <= clientHeight + 1) return;

      const rect = el.getBoundingClientRect();
      const top = Math.max(rect.top, 0) + EDGE_PX;
      const track = Math.min(rect.bottom, window.innerHeight) - EDGE_PX - top;
      const thumbHeight = Math.max(MIN_THUMB_PX, (track * clientHeight) / scrollHeight);
      const ratio = scrollTop / (scrollHeight - clientHeight);
      const y = top + (track - thumbHeight) * Math.min(1, Math.max(0, ratio));

      thumb.style.height = `${thumbHeight}px`;
      thumb.style.transform = `translate(${rect.right - EDGE_PX - 5}px, ${y}px)`;
      thumb.classList.add('on');
      window.clearTimeout(timer);
      timer = window.setTimeout(() => thumb.classList.remove('on'), HIDE_DELAY_MS);
    };
    // scroll 이벤트는 위로 전달되지 않아서 capture 단계에서 모든 스크롤 영역의 것을 받는다.
    document.addEventListener('scroll', handleScroll, { capture: true, passive: true });
    return () => {
      document.removeEventListener('scroll', handleScroll, { capture: true });
      window.clearTimeout(timer);
    };
  }, []);

  return <div ref={thumbRef} className="jg-scroll-thumb" aria-hidden="true" />;
}
