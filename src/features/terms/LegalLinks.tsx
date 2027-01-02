import { Link } from 'react-router';
import { ROUTES } from '@/constants/screens';
import { LEGAL_DOC_TYPE } from './legalDocs';

/** 이용약관·개인정보 처리방침 링크. 처리방침은 누구나 찾을 수 있어야 해서 메인·동의·마이페이지 아래에 둔다. */
export function LegalLinks({ className = '' }: { className?: string }) {
  return (
    <nav aria-label="약관" className={`flex gap-3 text-[13px] text-mute ${className}`}>
      <Link to={`${ROUTES.terms}/${LEGAL_DOC_TYPE.service}`} className="hover:text-ink">
        이용약관
      </Link>
      <Link
        to={`${ROUTES.terms}/${LEGAL_DOC_TYPE.privacyPolicy}`}
        className="font-bold hover:text-ink"
      >
        개인정보 처리방침
      </Link>
    </nav>
  );
}
