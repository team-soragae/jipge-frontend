import type { ChatMessage } from '@/features/chat/types';
import { CardRenderer } from '@/components/cards/CardRenderer';
import { LogoMark } from '@/components/layout/Logo';

/** 메시지 본문은 텍스트로만 렌더링한다(서버 HTML 실행 금지). */
export function MessageList({ messages }: { messages: ChatMessage[] }) {
  return (
    <ol className="m-0 list-none p-0" aria-live="polite">
      {messages.map((m) =>
        m.role === 'USER' ? (
          <li key={m.id} className="mx-auto mb-4 flex max-w-[720px] justify-end">
            <p className="m-0 max-w-[88%] rounded-2xl rounded-tr-sm bg-ink px-4 py-3 whitespace-pre-wrap text-white">
              {m.content}
            </p>
          </li>
        ) : (
          <li key={m.id} className="mx-auto mb-4 flex max-w-[720px] gap-2.5">
            <span className="flex-none">
              <LogoMark size={32} />
            </span>
            <div className="max-w-[88%] rounded-2xl rounded-tl-sm bg-sand px-4 py-3">
              {m.components.map((c) => (
                <CardRenderer key={c.componentId} component={c} />
              ))}
              {m.content ? (
                <p className="m-0 whitespace-pre-wrap">{m.content}</p>
              ) : (
                m.progressText && <p className="m-0 text-sm text-mute">{m.progressText}</p>
              )}
              {m.errorText && <p className="mt-2 mb-0 text-sm text-warn">{m.errorText}</p>}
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
