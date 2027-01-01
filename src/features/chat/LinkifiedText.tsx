import { Fragment, type ReactNode } from 'react';
import { safeHttpUrl } from '@/components/cards/cardFormat';

/** 글 속 http(s) 주소. 공백·따옴표·꺾쇠에서 끊는다. */
const URL_PATTERN = /https?:\/\/[^\s<>"']+/g;
/** 주소 끝에 붙은 문장 부호는 주소에서 뺀다("원문: https://…/a.pdf)." 같은 경우). */
const TRAILING_PUNCT = /[.,;:!?)\]}」』。、]+$/;

/**
 * 답변 글에서 http(s) 주소만 새 탭 링크로 바꿔 보여 준다(공고 원문 주소 등, jipge-ai#174).
 * HTML을 넣지 않고 글을 나눠 <a>로 그린다. http·https가 아닌 주소는 글자 그대로 둔다.
 */
export function LinkifiedText({ text }: { text: string }) {
  const parts: ReactNode[] = [];
  let last = 0;
  for (const match of text.matchAll(URL_PATTERN)) {
    const raw = match[0].replace(TRAILING_PUNCT, '');
    const start = match.index;
    const href = safeHttpUrl(raw);
    if (!href) continue;
    parts.push(text.slice(last, start));
    parts.push(
      <a
        key={start}
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="break-all text-coral-ink underline underline-offset-2"
      >
        {raw}
      </a>,
    );
    last = start + raw.length;
  }
  parts.push(text.slice(last));
  return parts.map((part, i) => <Fragment key={i}>{part}</Fragment>);
}
