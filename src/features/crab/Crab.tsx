import { useEffect, useImperativeHandle, useRef, type Ref } from 'react';
import { CrabRig, type CrabMood, type CrabProp } from './crabEngine';
import type { CrabReaction } from './crabReactions';

export interface CrabHandle {
  /** 말할 때 입을 한 번 벌린다 */
  pulse: () => void;
  /** 글을 쓸 때 한 번 끄덕인다 */
  nod: () => void;
}

interface CrabProps {
  size: number;
  /** 계속 유지하는 상태(대기·듣기·생각·말하기). 잠깐 반응이 끝나면 이 상태로 돌아간다. */
  mood?: CrabMood;
  /** mood일 때 쥐고 있을 소품 */
  hold?: CrabProp | null;
  /** 잠깐 하는 반응. id가 바뀔 때마다 재생한다. */
  reaction?: CrabReaction | null;
  className?: string;
  ref?: Ref<CrabHandle>;
}

/** 집게 소라게 캐릭터. 누르면 인사하고, 2번 연속이면 간지러워하고, 3번이면 어지러워한다(어지러운 동안은 클릭을 받지 않는다). */
export function Crab({
  size,
  mood = 'idle',
  hold = null,
  reaction = null,
  className,
  ref,
}: CrabProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const rigRef = useRef<CrabRig | null>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const rig = new CrabRig(host, size);
    rigRef.current = rig;
    return () => {
      rig.destroy();
      rigRef.current = null;
      host.innerHTML = '';
    };
  }, [size]);

  useImperativeHandle(ref, () => ({
    pulse: () => rigRef.current?.pulse(),
    nod: () => rigRef.current?.nod(),
  }));

  // 기본 상태가 바뀌면 바로 그 상태로 간다
  useEffect(() => {
    const rig = rigRef.current;
    if (!rig) return;
    rig.setBase(mood);
    rig.set(mood, 0, hold);
  }, [mood, hold, size]);

  // 잠깐 반응: 끝나면 then을 잇고, 다 끝나면 기본 상태로 돌아간다
  useEffect(() => {
    const rig = rigRef.current;
    if (!rig || !reaction) return;
    rig.set(reaction.mood, reaction.then ? 0 : reaction.ms, reaction.hold ?? null);
    if (reaction.say) rig.speak(reaction.say, reaction.ms + (reaction.then?.ms ?? 0));
    if (!reaction.then) return;
    const next = reaction.then;
    const timer = window.setTimeout(() => {
      rig.set(next.mood, next.ms, next.hold ?? null);
      if (next.say) rig.speak(next.say, next.ms);
    }, reaction.ms);
    return () => clearTimeout(timer);
  }, [reaction]);

  return (
    <div
      ref={hostRef}
      className={className}
      style={{ width: size, height: size }}
      role="img"
      aria-label="집게 소라게"
    />
  );
}
