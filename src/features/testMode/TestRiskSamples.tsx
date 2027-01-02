import { useEffect, useRef, useState } from 'react';
import { Icon } from '@/components/ui/Icon';
import { copyText } from '@/features/chat/copyText';

/**
 * 외부 테스트용 가짜 등기부 10개(화영 님 제작, public/samples/registry).
 * 이름·금액·권리 관계는 모두 지어낸 값이고, 주소는 주소 검색이 되도록 공공건물 주소만 빌렸다.
 * address는 각 파일 맨 위 "테스트할 때 입력하세요"의 도로명 검색어와 같다. hint는 파일에 들어 있는 권리 관계다.
 */
const SAMPLES = [
  { no: '01', address: '마포구 월드컵로 212', hint: '권리 관계 없음' },
  { no: '02', address: '서대문구 연희로 248', hint: '공동 소유(지분 절반씩)' },
  { no: '03', address: '송파구 올림픽로 326', hint: '근저당 1건' },
  { no: '04', address: '관악구 관악로 145', hint: '근저당 2건(1건은 금액 변경)' },
  { no: '05', address: '영등포구 당산로 123', hint: '가압류, 근저당' },
  { no: '06', address: '성동구 고산자로 270', hint: '압류, 경매 시작, 근저당' },
  { no: '07', address: '동대문구 천호대로 145', hint: '신탁' },
  { no: '08', address: '성북구 보문로 168', hint: '주택임차권' },
  { no: '09', address: '노원구 노해로 437', hint: '전세권' },
  { no: '10', address: '양천구 목동동로 105', hint: '지워진 가압류·근저당만 있음' },
] as const;

const sampleUrl = (no: string) => `${import.meta.env.BASE_URL}samples/registry/sample-${no}.pdf`;

/** 복사 결과 문구를 보여 주는 시간 */
const COPY_FEEDBACK_MS = 1800;

/** 위험분석 화면 위쪽: 테스트용 등기부를 골라 내려받고, 입력할 주소를 복사한다(테스트 모드 전용). */
export function TestRiskSamples() {
  const [copied, setCopied] = useState<{ no: string; isOk: boolean } | null>(null);
  const timerRef = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  const handleCopy = async (no: string, address: string) => {
    const isOk = await copyText(address);
    window.clearTimeout(timerRef.current);
    setCopied({ no, isOk });
    timerRef.current = window.setTimeout(() => setCopied(null), COPY_FEEDBACK_MS);
  };

  return (
    <section
      aria-labelledby="risk-samples-title"
      className="mb-5 md:rounded-2xl md:border md:border-line md:bg-surface md:p-5"
    >
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <h2 id="risk-samples-title" className="m-0 text-base font-extrabold">
          테스트용 등기부 내려받기
        </h2>
        <span className="rounded-full bg-coral-soft px-2.5 py-0.5 text-xs font-bold text-coral-ink">
          지어낸 가짜 등기부
        </span>
      </div>
      <p className="mt-1.5 mb-3 text-sm leading-relaxed text-mute break-keep">
        하나를 골라 내려받은 뒤 아래에 올려 주세요. 주소는 카드의 도로명주소를 검색해 고르고,{' '}
        <b className="text-ink">보증금은 1억 원(100000000)</b>,{' '}
        <b className="text-ink">동·호는 비워</b> 두세요.
      </p>
      <ul className="m-0 grid list-none grid-cols-1 gap-2 p-0 md:grid-cols-2">
        {SAMPLES.map((s) => {
          const copyState = copied?.no === s.no ? copied : null;
          return (
            <li
              key={s.no}
              className="flex items-center gap-2 rounded-xl border border-line bg-glass-2 py-2 pr-2 pl-2.5 md:gap-2.5"
            >
              <span
                aria-hidden="true"
                className="grid size-7 flex-none place-items-center rounded-full bg-sea text-xs font-extrabold text-on-coral md:size-8 md:text-[13px]"
              >
                {s.no}
              </span>
              <div className="min-w-0 flex-1">
                <p className="m-0 text-sm leading-snug font-bold break-keep">{s.address}</p>
                <p className="m-0 mt-0.5 text-xs leading-snug text-mute break-keep">{s.hint}</p>
              </div>
              <button
                type="button"
                onClick={() => void handleCopy(s.no, s.address)}
                aria-label={`${s.no}번 주소 복사: ${s.address}`}
                title="주소 복사"
                className="inline-flex min-h-9 flex-none items-center gap-1 rounded-lg px-2 text-xs font-semibold text-mute hover:bg-glass hover:text-coral-ink"
              >
                <Icon name={copyState?.isOk ? 'check' : 'copy'} size={15} />
                <span className="max-xl:sr-only">
                  {copyState ? (copyState.isOk ? '복사했어요' : '복사 못 함') : '주소 복사'}
                </span>
              </button>
              <a
                href={sampleUrl(s.no)}
                download={`테스트용_등기부_${s.no}.pdf`}
                aria-label={`${s.no}번 테스트용 등기부 내려받기`}
                className="inline-flex min-h-9 flex-none items-center gap-1 rounded-lg bg-coral px-2.5 text-xs font-bold text-on-coral hover:brightness-95"
              >
                <Icon name="download" size={15} />
                받기
              </a>
            </li>
          );
        })}
      </ul>
      <span role="status" className="sr-only">
        {copied && (copied.isOk ? `${copied.no}번 주소를 복사했어요` : '복사하지 못했어요')}
      </span>
    </section>
  );
}
