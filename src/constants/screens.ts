/** 화면 ID와 경로(요구사항 정의서 v2.0 1-2절). P2 화면(S07 체크리스트, S12 관리자)은 아직 라우트를 두지 않는다. */
export const ROUTES = {
  main: '/', // S01
  onboarding: '/onboarding', // S02
  chat: '/chat', // S03
  consent: '/consent', // S04 (API 콜백이 이 경로로 보낸다)
  login: '/login', // S06
  risk: '/risk', // S08
  policy: '/policy', // S09
  region: '/region', // S10
  my: '/me', // S11
  terms: '/terms', // 약관 본문(/terms/service, /terms/privacy, /terms/sensitive는 서버 약관의 contentUrl 경로. 개인정보 처리방침은 /terms/privacy-policy)
} as const;

export const MAX_GUEST_QUESTIONS = 10;
