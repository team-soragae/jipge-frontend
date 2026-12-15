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
