import { http } from '@/api/client';
import type { Agreement, ConsentResult, GuestSession, Me, Terms } from './types';

export const GOOGLE_LOGIN_PATH = '/api/v1/auth/oauth2/google';

/** 구글 로그인은 서버 리다이렉트로 시작한다. returnTo로 로그인 전 화면에 돌아온다(REQ-002). */
export function googleLoginUrl(returnTo?: string): string {
  return returnTo
    ? `${GOOGLE_LOGIN_PATH}?returnTo=${encodeURIComponent(returnTo)}`
    : GOOGLE_LOGIN_PATH;
}

export const ME_PATH = '/api/v1/me';

export async function fetchMe(): Promise<Me> {
  const { data } = await http.get<Me>(ME_PATH);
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

/** 지금 시행 중인 약관 목록(로그인 없이 볼 수 있음, REQ-061). */
export async function fetchTerms(): Promise<Terms[]> {
  const { data } = await http.get<Terms[]>('/api/v1/terms');
  return data;
}

/**
 * 약관 동의. 필수 3개에 모두 동의하면 ACTIVE가 되고 세션 쿠키가 다시 발급된다.
 * 만 14세 이상 확인에 agreed=false를 보내면 403 UNDER_14(가입 취소, 회원 삭제).
 */
export async function submitConsents(agreements: Agreement[]): Promise<ConsentResult> {
  const { data } = await http.post<ConsentResult>('/api/v1/me/consents', { agreements });
  return data;
}

/** 닉네임 수정, 온보딩 완료 표시(REQ-005). */
export async function updateMe(changes: {
  nickname?: string;
  onboardingCompleted?: boolean;
}): Promise<void> {
  await http.patch('/api/v1/me', changes);
}

/** 탈퇴: 회원 데이터를 즉시 삭제하고 쿠키를 지운다(REQ-006, D-13). */
export async function deleteMe(): Promise<void> {
  await http.delete('/api/v1/me');
}

/** 선택 동의(민감정보) 철회. 철회하면 소득·자산이 삭제된다(REQ-008). */
export async function revokeConsent(termsId: number): Promise<void> {
  await http.delete(`/api/v1/me/consents/${termsId}`);
}
