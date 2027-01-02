import { seoulDistrictName } from '@/constants/seoulDistricts';
import type { NoticeCardProps } from './cardProps';
import { applyStatusLabel, safeHttpUrl } from './cardFormat';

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
              {[seoulDistrictName(n.sigunguCode) ?? '서울 전체', period, applyStatusLabel(n.status)]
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
