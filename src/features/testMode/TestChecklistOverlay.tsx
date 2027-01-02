import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import {
  CHECKLIST,
  CHECKLIST_LEAD,
  CHECKLIST_TITLE,
  type ChecklistLine,
  useChecklistDone,
} from './testChecklist';
import { TEST_SURVEY_URL } from './testMode';

const LINE_CLASS: Record<ChecklistLine['kind'], string> = {
  example: 'text-ink',
  next: 'text-sea',
  text: 'text-ink',
  warn: 'font-bold text-bad',
};

/**
 * 테스트 체크리스트 전체 보기. 채팅 화면의 유리 패널(backdrop-filter) 안에서 열리므로,
 * 화면 전체를 덮도록 body에 바로 그린다. Esc, 바깥 누르기, 닫기 버튼으로 닫는다.
 */
export function TestChecklistOverlay({ onClose }: { onClose: () => void }) {
  const { done, toggle } = useChecklistDone();
  const dialogRef = useRef<HTMLDivElement>(null);

  // 열리면 창에 초점을 둔다. 폰에서 아래 버튼으로 스크롤되지 않게 맨 위에서 연다.
  useEffect(() => {
    dialogRef.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex overflow-y-auto bg-black/40 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="test-checklist-title"
        className="jg-fade m-auto outline-none w-full max-w-[560px] rounded-[22px] bg-surface p-[clamp(18px,3vw,28px)] text-ink shadow-[0_24px_60px_-16px_rgb(0_0_0/0.35)]"
      >
        <h2 id="test-checklist-title" className="m-0 mb-1 text-xl font-extrabold tracking-tight">
          {CHECKLIST_TITLE}
        </h2>
        <p className="mt-0 mb-4 text-sm leading-relaxed text-mute break-keep">{CHECKLIST_LEAD}</p>

        <ul className="m-0 grid list-none gap-2 p-0">
          {CHECKLIST.map((item) => {
            const isDone = done.includes(item.id);
            const inputId = `test-check-${item.id}`;
            return (
              <li
                key={item.id}
                className={`rounded-2xl border px-4 py-3 ${isDone ? 'border-sea bg-sea-soft' : 'border-line'}`}
              >
                <label htmlFor={inputId} className="flex cursor-pointer items-start gap-3">
                  <input
                    id={inputId}
                    type="checkbox"
                    checked={isDone}
                    onChange={() => toggle(item.id)}
                    className="mt-0.5 size-5 flex-none accent-[var(--color-sea)]"
                  />
                  <span className="min-w-0">
                    <b className={`block ${isDone ? 'text-mute line-through' : ''}`}>
                      {item.label}
                    </b>
                    {item.lines.map((line) => (
                      <span
                        key={line.text}
                        className={`mt-1 block text-sm leading-relaxed break-keep ${LINE_CLASS[line.kind]}`}
                      >
                        {line.text}
                      </span>
                    ))}
                  </span>
                </label>
              </li>
            );
          })}
        </ul>

        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <a
            href={TEST_SURVEY_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-[10px] bg-coral px-4 font-bold whitespace-nowrap text-on-coral hover:brightness-95"
          >
            <Icon name="send" size={16} />
            설문하러 가기
          </a>
          <Button onClick={onClose}>닫기</Button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
