export type MemberStatus = 'PENDING' | 'ACTIVE';

/** GET /api/v1/me */
export interface Me {
  id: number;
  nickname: string;
  email: string | null;
  profileImageUrl: string | null;
  role: 'USER' | 'ADMIN';
  status: MemberStatus;
  onboardingCompleted: boolean;
  usage: { dailyLimit: number; usedToday: number };
}

/** GET /api/v1/guest */
export interface GuestSession {
  questionLimit: number;
  questionsUsed: number;
  expiresAt: string;
}

/** 약관 유형. 민감정보(SENSITIVE, 선택)는 동의 화면(S04)이 아니라 소득·자산을 처음 저장할 때 받는다(D-18). */
export type TermsType = 'SERVICE' | 'PRIVACY' | 'AGE_14' | 'SENSITIVE';

/** GET /api/v1/terms 항목. 유형별로 지금 시행 중인 버전이다. */
export interface Terms {
  id: number;
  type: TermsType;
  version: string;
  required: boolean;
  /** 약관 본문 위치. 본문이 없는 유형(만 14세 이상 확인)은 null */
  contentUrl: string | null;
}

/** POST /api/v1/me/consents 요청의 한 건 */
export interface Agreement {
  termsId: number;
  agreed: boolean;
}

/** POST /api/v1/me/consents 응답. 필수 약관에 모두 동의했으면 ACTIVE */
export interface ConsentResult {
  memberStatus: MemberStatus;
}
