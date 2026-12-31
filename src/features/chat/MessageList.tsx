import type { ChatMessage } from '@/features/chat/types';
import { CardRenderer } from '@/components/cards/CardRenderer';
import { CrabAvatar } from '@/features/crab/CrabAvatar';
import { Button } from '@/components/ui/Button';

interface MessageListProps {
  messages: ChatMessage[];
  /** "다시 시도". 마지막 AI 말풍선에 retry가 있을 때만 버튼을 그린다. 답변을 받는 중이면 넘기지 않는다. */
  onRetry?: (message: ChatMessage) => void;
}

/** 메시지 본문은 텍스트로만 렌더링한다(서버 HTML 실행 금지). */
export function MessageList({ messages, onRetry }: MessageListProps) {
  const lastId = messages.at(-1)?.id;
  return (
    <ol className="jg-selectable m-0 list-none p-0" aria-live="polite">
      {messages.map((m) =>
        m.role === 'USER' ? (
          <li key={m.id} className="mx-auto mb-4 flex max-w-[720px] justify-end">
            <p className="m-0 max-w-[82%] rounded-[20px] rounded-br-md bg-coral px-4 py-3 leading-normal whitespace-pre-wrap text-on-coral">
              {m.content}
            </p>
          </li>
        ) : (
          <li key={m.id} className="mx-auto mb-4 flex max-w-[720px] gap-2.5">
            <CrabAvatar size={40} className="-mt-1 size-9 flex-none md:size-10" />
            <div className="max-w-[88%] min-w-0 rounded-[20px] rounded-tl-md border border-glass-line bg-glass-2 px-4 py-3 leading-relaxed">
              {m.components.map((c) => (
                <CardRenderer key={c.componentId} component={c} siblings={m.components} />
              ))}
              {m.content ? (
                <p className="m-0 whitespace-pre-wrap">{m.content}</p>
              ) : (
                m.progressText && <p className="m-0 text-sm text-mute">{m.progressText}</p>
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
          </li>
        ),
      )}
    </ol>
  );
}
