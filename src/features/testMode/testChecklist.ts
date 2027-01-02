import { useCallback, useSyncExternalStore } from 'react';

/*
 * 외부 테스트 체크리스트. 채팅 화면 소라게가 말풍선으로 하나씩 말하고, 누르면 전체 보기가 뜬다.
 * 문구는 용현이 준 "집게 테스트 체크리스트"를 그대로 옮겼다. 테스트마다 바뀌면 여기만 고친다.
 */

export type ChecklistLine = { kind: 'example' | 'next' | 'text' | 'warn'; text: string };

export interface ChecklistItem {
  id: string;
  label: string;
  lines: ChecklistLine[];
  /** 말풍선 두 번째 줄(없으면 lines의 첫 줄) */
  bubble?: string;
}

export const CHECKLIST_TITLE = '집게 테스트 체크리스트';
export const CHECKLIST_LEAD = '평소 말투로 편하게 물어보세요. 예시는 바꿔서 물어봐도 좋아요.';

export const CHECKLIST: ChecklistItem[] = [
  {
    id: 'region',
    label: '1. 동네 추천받기',
    lines: [
      {
        kind: 'example',
        text: '예) 강남역으로 출근하는데 보증금 3천에 월세 60으로 살 만한 동네 있어?',
      },
      { kind: 'next', text: '→ 이어서 예산이나 조건을 바꿔 다시 물어보세요.' },
    ],
  },
  {
    id: 'policy',
    label: '2. 지원정책 찾기',
    lines: [
      { kind: 'example', text: '예) 27살이고 월급 220만 원인데 월세 지원받을 수 있어?' },
      { kind: 'next', text: '→ 이어서 왜 되는지, 왜 안 되는지 물어보세요.' },
    ],
  },
  {
    id: 'risk',
    label: '3. 등기부 위험분석하기',
    lines: [
      { kind: 'text', text: '테스트용 등기부 파일을 올려 보세요.' },
      { kind: 'text', text: '주소는 파일 맨 위 도로명주소, 동·호는 비워 두기, 보증금은 1억 원' },
      { kind: 'warn', text: '※ 실제 등기부는 올리지 말아 주세요.' },
    ],
  },
  {
    id: 'knowledge',
    label: '4. 집 관련 상식 물어보기',
    lines: [{ kind: 'example', text: '예) 전입신고는 언제까지 해야 해? / 확정일자가 뭐야?' }],
  },
  {
    id: 'offtopic',
    label: '5. 집과 관련 없는 질문 해 보기',
    lines: [
      { kind: 'example', text: '예) 오늘 날씨 어때? / 맛집 추천해 줘' },
      { kind: 'next', text: '→ 답할 수 없다고 잘 안내하는지 봐 주세요.' },
    ],
  },
  {
    id: 'mypage',
    label: '(선택) 마이페이지 써 보기',
    lines: [
      { kind: 'text', text: '희망 지역과 예산을 저장하고, 새 대화에서 동네를 추천받아 보세요.' },
      { kind: 'next', text: '→ 저장한 내용을 AI가 알고 있는지 봐 주세요.' },
    ],
  },
  {
    id: 'survey',
    label: '6. 설문 참여하기',
    lines: [],
    bubble: '다 해 봤으면 설문에 꼭 참여해 주세요.',
  },
];

/* 체크한 항목(브라우저에 기억). 테스트를 다시 시작하게 하려면 뒤 숫자를 올린다. */
const DONE_KEY = 'jg-test-checklist-v1';
const listeners = new Set<() => void>();

const readDone = (): string => {
  try {
    return localStorage.getItem(DONE_KEY) ?? '';
  } catch {
    return '';
  }
};

const subscribe = (onChange: () => void) => {
  listeners.add(onChange);
  return () => listeners.delete(onChange);
};

/** 체크한 항목 id 목록과 체크 토글 */
export function useChecklistDone() {
  const raw = useSyncExternalStore(subscribe, readDone);
  const done = raw ? raw.split(',') : [];
  const toggle = useCallback((id: string) => {
    const current = readDone();
    const ids = current ? current.split(',') : [];
    const next = ids.includes(id) ? ids.filter((v) => v !== id) : [...ids, id];
    try {
      localStorage.setItem(DONE_KEY, next.join(','));
    } catch {
      // 저장하지 못하면 체크가 기억되지 않을 뿐이다.
    }
    listeners.forEach((l) => l());
  }, []);
  return { done, toggle };
}
