import { useEffect, useState } from 'react';
import { useLocation } from 'react-router';
import { Button } from '@/components/ui/Button';
import { ROUTES } from '@/constants/screens';
import { useMe } from '@/features/auth/useMe';
import { IS_TEST_MODE, TEST_COPY } from './testMode';
import { SurveyLink } from './TestNotice';

/** 안내를 본 기록. 문구를 크게 바꿔 다시 보여 줘야 하면 뒤 숫자를 올린다. */
const SEEN_KEY = 'jg-test-notice-seen-v1';

/** 로그인·동의·약관 화면에는 띄우지 않는다(로그인 화면은 안내 상자가 따로 있다). */
const SKIP_PATHS = [ROUTES.login, ROUTES.consent, ROUTES.terms];

const markSeen = () => {
  try {
    localStorage.setItem(SEEN_KEY, '1');
  } catch {
    // 저장하지 못하면 다음에 다시 보일 뿐이다.
  }
};

const hasSeen = () => {
  try {
    return localStorage.getItem(SEEN_KEY) === '1';
  } catch {
    return false;
  }
};

/**
 * 외부 테스트 안내 팝업. 테스트 모드에서 로그인 후 처음 들어온 화면에 한 번 띄운다(브라우저마다 한 번).
 * 테스트 모드가 아니면 그리지 않는다.
 */
export function TestNoticePopup() {
  const { pathname } = useLocation();
  const { isMember } = useMe();
  const [isOpen, setIsOpen] = useState(() => IS_TEST_MODE && !hasSeen());
  const isSkipped = SKIP_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  // 회원 확인이 끝난 뒤에만 띄운다(비회원은 로그인 화면으로 가는 중).
  const isShown = isOpen && isMember && !isSkipped;

  const handleClose = () => {
    setIsOpen(false);
    markSeen();
  };

  useEffect(() => {
    if (!isShown) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setIsOpen(false);
      markSeen();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isShown]);

  if (!isShown) return null;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="test-notice-title"
        className="jg-fade w-full max-w-[440px] rounded-[22px] bg-surface p-6 shadow-[0_24px_60px_-16px_rgb(0_0_0/0.35)]"
      >
        <h2 id="test-notice-title" className="m-0 mb-3 text-xl font-extrabold tracking-tight">
          {TEST_COPY.noticeTitle}
        </h2>
        <ul className="m-0 mb-5 grid list-disc gap-1.5 pl-5 text-sm leading-relaxed">
          {TEST_COPY.noticeBody.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
        <div className="flex flex-wrap justify-end gap-2">
          <SurveyLink />
          <Button variant="primary" autoFocus onClick={handleClose}>
            확인했어요
          </Button>
        </div>
      </div>
    </div>
  );
}
