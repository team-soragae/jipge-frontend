import { useEffect, useRef, useState } from 'react';
import type { ChatMessage } from '@/features/chat/types';
import { CardRenderer } from '@/components/cards/CardRenderer';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { LinkifiedText } from './LinkifiedText';
import { copyText } from '@/features/chat/copyText';

interface MessageListProps {
  messages: ChatMessage[];
  /** 지금 답변을 받고 있는 AI 말풍선 id. 이 말풍선 글 끝에 깜빡이는 커서를 붙인다. */
  streamingId?: string | null;
  /** "다시 시도". 마지막 AI 말풍선에 retry가 있을 때만 버튼을 그린다. 답변을 받는 중이면 넘기지 않는다. */
  onRetry?: (message: ChatMessage) => void;
}

/** 복사 결과 문구를 보여 주는 시간 */
const COPY_FEEDBACK_MS = 1800;

/**
 * 메시지 본문은 텍스트로만 렌더링한다(서버 HTML 실행 금지).
 * 말한 쪽은 색(AI 흰색, 사용자 주황)과 함께 테두리, 뾰족한 위 모서리(AI 왼쪽, 사용자 오른쪽)로 구분한다.
 * 소라게는 입력칸 옆에 있으니 말풍선마다 얼굴을 붙이지 않는다.
 */
export function MessageList({ messages, streamingId = null, onRetry }: MessageListProps) {
  const lastId = messages.at(-1)?.id;
  const [copied, setCopied] = useState<{ id: string; isOk: boolean } | null>(null);
  const timerRef = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  /** 답변 본문 글자만 복사한다(카드·진행 문구 제외). */
  const handleCopy = async (m: ChatMessage) => {
    const isOk = await copyText(m.content);
    window.clearTimeout(timerRef.current);
    setCopied({ id: m.id, isOk });
    timerRef.current = window.setTimeout(() => setCopied(null), COPY_FEEDBACK_MS);
  };

  return (
    <ol className="jg-selectable m-0 list-none p-0" aria-live="polite">
      {messages.map((m) => {
        if (m.role === 'USER') {
          return (
            <li key={m.id} className="mx-auto mb-4 flex max-w-[720px] justify-end">
              <p className="m-0 max-w-[82%] rounded-[20px] rounded-tr-[3px] border-[1.5px] border-coral-ink bg-coral px-4 py-3 leading-normal whitespace-pre-wrap text-on-coral">
                {m.content}
              </p>
            </li>
          );
        }
        const isStreaming = m.id === streamingId;
        const canCopy = !isStreaming && m.status === 'COMPLETE' && !m.errorText && !!m.content;
        const copyState = copied?.id === m.id ? copied : null;
        return (
          <li key={m.id} className="group mx-auto mb-4 flex max-w-[720px]">
            <div className="max-w-[88%] min-w-0">
              <div className="rounded-[20px] rounded-tl-[3px] border-[1.5px] border-mute/35 bg-glass-2 px-4 py-3 leading-relaxed">
                {m.content ? (
                  <p className="m-0 whitespace-pre-wrap">
                    <LinkifiedText text={m.content} />
                    {isStreaming && <span className="jg-caret" aria-hidden="true" />}
                  </p>
                ) : (
                  m.progressText && <p className="m-0 text-sm text-mute">{m.progressText}</p>
                )}
                {m.components.length > 0 && (
                  // 답변을 먼저 읽고 카드를 보도록 글 아래에 그린다. 말풍선 끝이라 마지막 카드의 아래 여백은 뺀다
                  <div
                    className={`[&>*:last-child]:mb-0 ${m.content || m.progressText ? 'mt-3.5' : ''}`}
                  >
                    {m.components.map((c) => (
                      <CardRenderer key={c.componentId} component={c} siblings={m.components} />
                    ))}
                  </div>
                )}
                {m.errorText && <p className="mt-2 mb-0 text-sm text-warn">{m.errorText}</p>}
                {m.retry && onRetry && m.id === lastId && (
                  <Button className="mt-2" onClick={() => onRetry(m)}>
                    다시 시도
                  </Button>
                )}
                {m.status === 'PARTIAL' && !m.errorText && (
                  <p className="mt-2 mb-0 text-xs text-warn">답변이 중간에 멈췄어요.</p>
                )}
              </div>
              {canCopy && (
                // 마우스가 있는 넓은 화면은 말풍선에 올리거나 키보드로 갈 때만 보인다.
                // 휴대폰(768px 미만)과 터치 화면은 늘 보인다.
                <div className="mt-1 flex items-center gap-1.5 transition-opacity mouse-md:opacity-0 mouse-md:group-focus-within:opacity-100 mouse-md:group-hover:opacity-100">
                  <button
                    type="button"
                    onClick={() => void handleCopy(m)}
                    aria-label="답변 복사"
                    className="inline-flex min-h-8 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-mute hover:bg-glass-2 hover:text-coral-ink"
                  >
                    <Icon name={copyState?.isOk ? 'check' : 'copy'} size={15} />
                    {copyState ? (copyState.isOk ? '복사했어요' : '복사하지 못했어요') : '복사'}
                  </button>
                  <span role="status" className="sr-only">
                    {copyState &&
                      (copyState.isOk
                        ? '답변을 복사했어요'
                        : '복사하지 못했어요. 글자를 길게 눌러 직접 복사해 주세요')}
                  </span>
                </div>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
