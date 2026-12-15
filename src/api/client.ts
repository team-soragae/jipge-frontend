import axios, { AxiosError } from 'axios';
import type { ProblemDetails } from './types';

/**
 * 공통 HTTP 클라이언트.
 * - 단일 도메인이라 baseURL 없이 /api·/ai 경로를 그대로 쓴다(D-08).
 * - 인증은 HttpOnly 쿠키라 withCredentials만 켠다.
 * - CSRF 이중 제출: XSRF-TOKEN 쿠키 값을 X-CSRF-Token 헤더로 보낸다(API 명세서 공통).
 */
export const http = axios.create({
  withCredentials: true,
  xsrfCookieName: 'XSRF-TOKEN',
  xsrfHeaderName: 'X-CSRF-Token',
  headers: { 'Content-Type': 'application/json' },
});

/** 서버 오류를 Problem Details 형태로 꺼낸다. 형식이 다르면 null. */
export function toProblem(error: unknown): ProblemDetails | null {
  if (!(error instanceof AxiosError)) return null;
  const data = error.response?.data as Partial<ProblemDetails> | undefined;
  if (!data || typeof data.code !== 'string') return null;
  return data as ProblemDetails;
}

/** 화면에 보여 줄 오류 문구. 서버 detail(정책정의서 13절 문구)을 우선한다. */
export function errorMessage(error: unknown): string {
  return toProblem(error)?.detail ?? '잠시 후 다시 시도해주세요.';
}
