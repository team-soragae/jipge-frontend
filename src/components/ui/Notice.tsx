import type { ReactNode } from 'react';

/** 개발 중 안내(서버 연결 전 등). 기능이 붙으면 지운다. */
export function DevNotice({ children }: { children: ReactNode }) {
  return (
    <p className="mb-4 rounded-lg bg-sea-soft px-3 py-2 text-[13px] leading-snug text-sea">
      {children}
    </p>
  );
}

/** 목업 모드(npm run dev:mock)일 때만 보인다. 서버가 아직 없는 API를 프론트 목업이 대신 응답한다. */
export function MockNotice() {
  if (import.meta.env.MODE !== 'mock') return null;
  return (
    <DevNotice>
      목업 모드: 탭 실행·결과 조회·등기부·회원 프로필 API는 프론트 목업이 명세 형식으로 응답해요.
    </DevNotice>
  );
}
