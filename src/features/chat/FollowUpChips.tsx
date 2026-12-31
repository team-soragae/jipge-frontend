interface FollowUpChipsProps {
  questions: string[];
  onAsk: (question: string) => void;
}

/**
 * 마지막 AI 답변 아래 후속 질문 칩. 누르면 바로 보낸다.
 * 넓은 화면은 줄을 바꿔 감싸고, 휴대폰은 한 줄로 두고 옆으로 밀어 본다.
 */
export function FollowUpChips({ questions, onAsk }: FollowUpChipsProps) {
  if (!questions.length) return null;
  return (
    <div className="mx-auto mb-4 max-w-[720px] md:pl-[50px]">
      <ul
        aria-label="이어서 물어볼 질문"
        className="-mx-[clamp(12px,3vw,32px)] my-0 flex list-none gap-2 overflow-x-auto px-[clamp(12px,3vw,32px)] py-0.5 md:mx-0 md:flex-wrap md:overflow-visible md:px-0"
      >
        {questions.map((q) => (
          <li key={q} className="flex-none">
            <button
              type="button"
              onClick={() => onAsk(q)}
              className="min-h-9 rounded-full border border-glass-line bg-glass-2 px-3.5 text-sm font-semibold whitespace-nowrap hover:border-coral hover:text-coral-ink"
            >
              {q}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
