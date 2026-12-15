import { http } from '@/api/client';
import type { GuestSession, Me } from './types';

export const GOOGLE_LOGIN_PATH = '/api/v1/auth/oauth2/google';

/** 구글 로그인은 서버 리다이렉트로 시작한다. returnTo로 로그인 전 화면에 돌아온다(REQ-002). */
export function googleLoginUrl(returnTo?: string): string {
  return returnTo
    ? `${GOOGLE_LOGIN_PATH}?returnTo=${encodeURIComponent(returnTo)}`
    : GOOGLE_LOGIN_PATH;
}

export async function fetchMe(): Promise<Me> {
  const { data } = await http.get<Me>('/api/v1/me');
  return data;
}

export async function fetchGuest(): Promise<GuestSession> {
  const { data } = await http.get<GuestSession>('/api/v1/guest');
  return data;
}

export async function issueCsrfToken(): Promise<void> {
  await http.get('/api/v1/auth/csrf');
}

export async function logout(): Promise<void> {
  await http.post('/api/v1/auth/logout');
}
