/**
 * 로그인 전 화면 경로(returnTo) 보관(화면설계서 3.1절).
 * 구글 콜백이 PENDING 회원을 /consent로 보낼 때는 returnTo가 넘어오지 않으므로,
 * 구글 버튼을 누를 때 sessionStorage에 보관했다가 온보딩(S02)을 마친 뒤 꺼내 쓰고 지운다.
 */
const STORAGE_KEY = 'jipge.returnTo';

/** 같은 사이트의 경로(/로 시작, //는 제외)만 인정한다. 아니면 null. */
export function safeReturnTo(path: string | null | undefined): string | null {
  if (!path || !path.startsWith('/') || path.startsWith('//')) return null;
  return path;
}

export function saveReturnTo(path: string | null | undefined): void {
  const safe = safeReturnTo(path);
  try {
    if (safe) sessionStorage.setItem(STORAGE_KEY, safe);
    else sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // 저장소를 쓸 수 없으면(사생활 보호 모드 등) 돌아갈 경로 없이 진행한다.
  }
}

/** 보관한 경로를 꺼내고 지운다. 없으면 null. */
export function takeReturnTo(): string | null {
  try {
    const path = sessionStorage.getItem(STORAGE_KEY);
    sessionStorage.removeItem(STORAGE_KEY);
    return safeReturnTo(path);
  } catch {
    return null;
  }
}
