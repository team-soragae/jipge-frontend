import { useEffect, useState, type ReactNode } from 'react';
import { CHECKLIST, TEST_PERIOD, useChecklistDone } from './testChecklist';
import { TestChecklistOverlay } from './TestChecklistOverlay';

/** 말풍선이 바뀌는 간격 */
const BUBBLE_MS = 3000;

/** 말풍선 자리. 채팅 목록 아래 여백에 더해서 마지막 메시지가 말풍선에 가리지 않게 한다. */
export const TEST_GUIDE_SPACE = 104;

type Bubble = { key: string; head: string; title: string; sub: string };

const INTRO: Bubble = {
  key: 'intro',
  head: '테스트 체크리스트',
  title: '이런 걸 테스트해 줘!',
  sub: '이 말풍선을 누르면 체크리스트 전체를 볼 수 있어.',
};

/** 테스트 기간 안내. 체크 항목이 아니라 말풍선이 돌아가는 중에 한 번씩 말한다. */
const PERIOD: Bubble = {
  key: 'period',
  head: '테스트 기간',
  title: `테스트는 ${TEST_PERIOD.end}까지야!`,
  sub: `${TEST_PERIOD.start}부터 ${TEST_PERIOD.end}까지 써 볼 수 있어.`,
};

const ALL_DONE: Bubble = {
  key: 'all-done',
  head: '테스트 체크리스트',
  title: '다 해 봤구나, 고마워!',
  sub: '설문에 꼭 참여해 주세요. 이 말풍선을 누르면 설문으로 갈 수 있어.',
};

/**
 * 외부 테스트 모드의 채팅 소라게 안내. 소라게를 감싸고, 입력칸 줄 위에 체크리스트 말풍선을 3초마다 바꿔 띄운다.
 * 체크리스트 사이에 테스트 기간 안내도 한 번씩 말한다.
 * 말풍선을 누르면 체크리스트 전체 보기가 뜬다. 소라게를 누르면 원래대로 인사·간지러움·어지러움 반응만 한다.
 * 말풍선은 가장 가까운 position 조상(채팅 입력 줄) 기준으로 그 위에 뜨므로, 입력칸을 가리지 않는다.
 */
export function TestCrabGuide({ crabSize, children }: { crabSize: number; children: ReactNode }) {
  const { done } = useChecklistDone();
  const [step, setStep] = useState(0);
  const [isHover, setIsHover] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  const todo = CHECKLIST.filter((item) => !done.includes(item.id));
  const bubbles: Bubble[] = todo.length
    ? [
        INTRO,
        PERIOD,
        ...todo.map((item) => ({
          key: item.id,
          head: `테스트 체크리스트 · 남은 ${todo.length}개`,
          title: item.label,
          sub: item.lines[0]?.text ?? '',
        })),
      ]
    : [ALL_DONE, PERIOD];
  const bubble = bubbles[step % bubbles.length];
  const isPaused = isHover || isOpen;

  useEffect(() => {
    if (isPaused) return;
    const timer = window.setInterval(() => setStep((s) => s + 1), BUBBLE_MS);
    return () => clearInterval(timer);
  }, [isPaused]);

  return (
    <>
      {children}
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        onMouseEnter={() => setIsHover(true)}
        onMouseLeave={() => setIsHover(false)}
        aria-label="테스트 체크리스트 전체 보기"
        className="absolute bottom-full left-0 z-10 mb-2 w-[min(360px,100%)] rounded-2xl border border-line bg-surface px-3.5 py-2.5 text-left text-[13px] leading-snug shadow-[0_10px_28px_-10px_rgb(0_0_0/0.3)] hover:border-coral"
      >
        <span key={bubble.key} className="jg-fade block">
          <span className="block text-[11px] font-bold text-coral-ink">{bubble.head}</span>
          <b className="mt-0.5 block text-sm text-ink">{bubble.title}</b>
          <span className="mt-0.5 line-clamp-2 text-mute break-keep">{bubble.sub}</span>
        </span>
        {/* 꼬리: 소라게 가운데를 가리킨다 */}
        <span
          aria-hidden="true"
          className="absolute -bottom-[7px] size-3 rotate-45 border-r border-b border-line bg-surface"
          style={{ left: Math.max(crabSize / 2 - 6, 14) }}
        />
      </button>
      {isOpen && <TestChecklistOverlay onClose={() => setIsOpen(false)} />}
    </>
  );
}
