import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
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
  if (!(error instanceof AxiosError) || !error.response) return null;
  const data = error.response.data as
    (Partial<ProblemDetails> & { message?: string; request_id?: string }) | undefined;
  if (!data || typeof data.code !== 'string') return null;
  // AI 서버(FastAPI)는 지금 { code, message, detail: null, request_id }로 준다. status는 본문에 없다.
  // 본문 대신 HTTP 상태를 쓰고, 문구는 detail이 없으면 message를 쓴다.
  return {
    type: data.type ?? 'about:blank',
    title: data.title ?? '',
    status: error.response.status,
    code: data.code,
    detail: data.detail ?? data.message ?? '',
    retryable: data.retryable ?? false,
    requestId: data.requestId ?? data.request_id ?? '',
  };
}

export const REFRESH_PATH = '/api/v1/auth/refresh';
/** 재발급을 시도하지 않는 경로. 재발급 자신과 로그아웃은 401이어도 그대로 돌려준다. */
const NO_REFRESH_PATHS = [REFRESH_PATH, '/api/v1/auth/logout'];

/** 세션을 되살리지 못했을 때 할 일. 화면 쪽(App)이 등록한다. failedUrl은 실패한 원래 요청 경로다. */
type SessionLostHandler = (failedUrl: string) => void;
let sessionLostHandler: SessionLostHandler = () => undefined;

export function setSessionLostHandler(handler: SessionLostHandler): void {
  sessionLostHandler = handler;
}

/** 진행 중인 재발급. 여러 요청이 한꺼번에 401을 받아도 재발급은 한 번만 한다. */
let refreshing: Promise<boolean> | null = null;

/** 세션 JWT를 재발급한다(리프레시 쿠키 회전, 204). 실패하면 false. */
export function refreshSession(): Promise<boolean> {
  refreshing ??= http
    .post(REFRESH_PATH)
    .then(() => true)
    .catch(() => false)
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

export const CSRF_PATH = '/api/v1/auth/csrf';

/** 진행 중인 CSRF 토큰 발급. 여러 요청이 한꺼번에 403을 받아도 발급은 한 번만 한다. */
let issuingCsrf: Promise<boolean> | null = null;

/**
 * XSRF-TOKEN 쿠키를 받는다(204). 이미 있으면 서버가 그대로 둔다. 실패하면 false.
 * 구글 로그인을 하면 서버가 이 쿠키를 지우므로, 화면을 처음 열 때와 403 CSRF_INVALID를 받았을 때 부른다
 * (백엔드 AuthController·CsrfConfig 설명).
 */
export function issueCsrfToken(): Promise<boolean> {
  issuingCsrf ??= http
    .get(CSRF_PATH)
    .then(() => true)
    .catch(() => false)
    .finally(() => {
      issuingCsrf = null;
    });
  return issuingCsrf;
}

type RetriableConfig = InternalAxiosRequestConfig & {
  _sessionRetried?: boolean;
  _csrfRetried?: boolean;
};

/**
 * 세션 만료 처리(API 명세서 공통 "회원 인증·리프레시").
 * 401 SESSION_EXPIRED를 받으면 재발급하고 원래 요청을 한 번 다시 보낸다.
 * 403 CSRF_INVALID를 받으면 CSRF 토큰을 받고 원래 요청을 한 번 다시 보낸다.
 * 재발급도 실패하면 sessionLostHandler를 부르고 원래 오류를 그대로 돌려준다.
 * SSE(EventSource)는 이 경로를 타지 않지만, 턴·실행 접수 POST가 먼저 재발급하므로 구독할 때는 쿠키가 새것이다.
 */
http.interceptors.response.use(undefined, async (error: unknown) => {
  const config = error instanceof AxiosError ? (error.config as RetriableConfig) : undefined;
  const problem = toProblem(error);
  // CSRF 토큰이 없거나 틀리면(로그인 직후 첫 POST 등) 토큰을 받고 원래 요청을 한 번 다시 보낸다.
  if (
    config &&
    problem?.status === 403 &&
    problem.code === 'CSRF_INVALID' &&
    !config._csrfRetried &&
    (await issueCsrfToken())
  ) {
    config._csrfRetried = true;
    return http.request(config);
  }
  if (
    !config ||
    problem?.status !== 401 ||
    problem.code !== 'SESSION_EXPIRED' ||
    config._sessionRetried ||
    NO_REFRESH_PATHS.includes(config.url ?? '')
  ) {
    throw error;
  }
  if (await refreshSession()) {
    config._sessionRetried = true;
    return http.request(config);
  }
  sessionLostHandler(config.url ?? '');
  throw error;
});

/** 화면에 보여 줄 오류 문구. 서버 detail(정책정의서 13절 문구)을 우선한다. */
export function errorMessage(error: unknown): string {
  return toProblem(error)?.detail || '잠시 후 다시 시도해주세요.';
}
