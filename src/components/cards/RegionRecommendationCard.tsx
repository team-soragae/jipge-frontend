import type { MarketPrice, RegionCardProps } from './cardProps';
import { formatManwon, RENT_TYPE_LABEL, STRENGTH_LABEL, TYPE_ADVICE_LABEL } from './cardFormat';

/** 시세 한 줄. 동 실거래가 없으면 구 단위 추정 범위를 함께 보여 준다. */
function PriceLine({ price }: { price: MarketPrice }) {
  const label = RENT_TYPE_LABEL[price.rentType] ?? price.rentType;
  const deposit = formatManwon(price.depositKrw);
  const rent = formatManwon(price.monthlyRentKrw);
  const main =
    price.rentType === 'MONTHLY'
      ? [deposit && `보증금 ${deposit}`, rent && `월 ${rent}`].filter(Boolean).join(' / ')
      : deposit;
  const range = price.estimateRange;
  return (
    <li className="list-none">
      <span className="font-semibold">{label}</span> {main ?? '시세 정보 없음'}
      {range && (
        <span className="text-mute">
          {' '}
          (구 단위 추정
          {range.depositP25Krw !== null &&
            ` · 보증금 ${formatManwon(range.depositP25Krw)}~${formatManwon(range.depositP75Krw)}`}
          {range.monthlyRentP25Krw !== null &&
            ` · 월 ${formatManwon(range.monthlyRentP25Krw)}~${formatManwon(range.monthlyRentP75Krw)}`}
          )
        </span>
      )}
      <span className="text-xs text-mute"> · 거래 {price.sampleCount}건</span>
    </li>
  );
}

/**
 * 지역추천 결과(REQ-024·025·029). props는 jipge-ai housing_recommend_regions 7절.
 * 통근 시간은 계산값이라 "예상"을 붙인다(지역추천 설계서 4.4 ②, 범위 표시는 결정 전).
 */
export function RegionRecommendationCard({ props }: { props: RegionCardProps }) {
  const { regions, relaxSuggestions, evaluationDate, workLocation } = props;
  /** 통근 기준 이름표가 오면 "강남역 기준 예상 통근 20분"처럼 쓴다(지역추천 명세 6절 work_location). */
  const commutePrefix = workLocation ? `${workLocation.label} 기준 ` : '';

  if (regions.length === 0) {
    return (
      <div>
        <p className="m-0 text-sm">조건에 맞는 동네를 찾지 못했어요.</p>
        {relaxSuggestions.length > 0 ? (
          <p className="mt-1 mb-0 text-sm text-mute">
            조건을 조금 바꾸면 찾을 수 있어요. 아래 답변의 제안을 참고해 주세요.
          </p>
        ) : (
          <p className="mt-1 mb-0 text-sm text-mute">예산이나 통근 조건을 바꿔 다시 찾아 주세요.</p>
        )}
      </div>
    );
  }

  return (
    <div>
      <ol className="m-0 grid gap-2.5 p-0">
        {regions.map((r) => {
          const advice = TYPE_ADVICE_LABEL[r.typeAdvice?.reasonCode ?? ''];
          return (
            <li key={r.bjdCode} className="list-none rounded-xl border border-line px-3 py-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-sm font-bold text-coral-ink">{r.rank}위</span>
                <b>
                  {r.sigunguName} {r.dongName}
                </b>
                {r.commuteMinutes !== null && (
                  <span className="text-sm text-mute">
                    {commutePrefix}예상 통근 {r.commuteMinutes}분
                  </span>
                )}
              </div>
              <div className="mt-1 flex flex-wrap gap-1">
                {r.strengthFactors.map((f) => (
                  <span
                    key={f}
                    className="rounded-full bg-sea-soft px-2 py-0.5 text-xs font-semibold text-sea"
                  >
                    {STRENGTH_LABEL[f] ?? f}
                  </span>
                ))}
                {advice && (
                  <span className="rounded-full bg-coral-soft px-2 py-0.5 text-xs font-semibold text-coral-ink">
                    {advice}
                  </span>
                )}
              </div>
              <ul className="mt-1.5 mb-0 grid gap-0.5 p-0 text-sm">
                {r.marketPrices.map((p) => (
                  <PriceLine key={p.rentType} price={p} />
                ))}
              </ul>
            </li>
          );
        })}
      </ol>
      <p className="mt-2 mb-0 text-xs text-mute">
        {evaluationDate && `${evaluationDate} 기준 · `}통근 시간은 대중교통 기준 예상값이에요.
      </p>
    </div>
  );
}
