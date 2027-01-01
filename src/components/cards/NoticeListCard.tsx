import { seoulDistrictName } from '@/constants/seoulDistricts';
import type { NoticeCardProps } from './cardProps';
import { safeHttpUrl } from './cardFormat';

/** 접수 상태 표시 문구. 값은 AI 서버 ApplicationStatus(UPCOMING·OPEN·CLOSED·ALWAYS_OPEN)다. */
const NOTICE_STATUS_LABEL: Record<string, string> = {
  UPCOMING: '접수 예정',
  OPEN: '모집 중',
  CLOSED: '접수 마감',
  ALWAYS_OPEN: '상시 모집',
};

/** 모르는 값은 영어 코드를 보이지 않게 빼고, 한국어로 온 값은 그대로 둔다. */
const statusLabel = (status?: string | null) => {
  if (!status) return null;
  return NOTICE_STATUS_LABEL[status] ?? (/^[A-Z_]+$/.test(status) ? null : status);
};

/**
 * 공공임대 공고(REQ-028·036). props 필드 이름은 [제안]이다(cardProps.ts NoticeItem 참고).
 * 이전 공고면 "이전 공고 기준"과 다음 예상 시기를 함께 보여 준다.
 */
export function NoticeListCard({ props }: { props: NoticeCardProps }) {
  if (props.notices.length === 0) {
    return <p className="m-0 text-sm text-mute">지금 모집 중인 공고가 없어요.</p>;
  }
  return (
    <ul className="m-0 grid gap-2 p-0">
      {props.notices.map((n) => {
        const url = safeHttpUrl(n.url);
        const period = [n.applyStartDate, n.applyEndDate].filter(Boolean).join(' ~ ');
        return (
          <li key={n.noticeId} className="list-none rounded-xl border border-line px-3 py-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              {url ? (
                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-bold text-ink underline-offset-2 hover:underline"
                >
                  {n.title}
                </a>
              ) : (
                <b>{n.title}</b>
              )}
              {n.isPrevious && (
                <span className="rounded-full bg-sand px-2 py-0.5 text-xs font-bold text-mute">
                  이전 공고 기준
                </span>
              )}
            </div>
            <p className="mt-0.5 mb-0 text-[13px] text-mute">
              {[seoulDistrictName(n.sigunguCode) ?? '서울 전체', period, statusLabel(n.status)]
                .filter(Boolean)
                .join(' · ')}
            </p>
            {n.isPrevious && n.nextExpectedText && (
              <p className="mt-0.5 mb-0 text-[13px] text-mute">
                다음 모집 예상: {n.nextExpectedText}
              </p>
            )}
          </li>
        );
      })}
    </ul>
  );
}
