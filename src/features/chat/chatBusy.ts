import { useSyncExternalStore } from 'react';

/*
 * 채팅 답변을 받는 중인지. ChatPage가 알리고, 사이드바의 최근 대화·집게와 새 대화가 읽어서
 * 답변 중에는 다른 대화로 옮기지 못하게 한다(받던 답변이 다른 대화에 섞이지 않게).
 */
let isBusy = false;
const listeners = new Set<() => void>();

export function setChatBusy(next: boolean) {
  if (isBusy === next) return;
  isBusy = next;
  listeners.forEach((listener) => listener());
}

export function useChatBusy(): boolean {
  return useSyncExternalStore(
    (onChange) => {
      listeners.add(onChange);
      return () => listeners.delete(onChange);
    },
    () => isBusy,
  );
}
