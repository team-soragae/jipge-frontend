/** 공통 오류 응답(API 명세서 v2.0 · 공통). 기능별 요청·응답 타입은 각 features 폴더에 둔다. */
export interface ProblemDetails {
  type: string;
  title: string;
  status: number;
  code: string;
  detail: string;
  retryable: boolean;
  requestId: string;
}
