import type { ReactNode } from 'react';

/*
 * 외부 테스트 안내(로그인 후 팝업 본문). 문구는 1차 사용자 테스트 안내문을 그대로 옮겼다.
 * 테스트마다 바뀌는 기능 안내는 이 파일에서 고친다.
 */

const FEATURES = [
  {
    title: '동네 추천',
    tone: 'bg-sea-soft',
    items: [
      '출퇴근할 곳과 예산에 맞는 동네를 추천받아 보세요.',
      '마음에 안 들면 예산이나 조건을 바꿔서 다시 물어보세요.',
    ],
  },
  {
    title: '지원정책 찾기',
    tone: 'bg-sand',
    items: [
      '받을 수 있는 월세 지원이나 공공임대를 찾아보세요.',
      '왜 되는지, 왜 안 되는지 이어서 물어보세요.',
    ],
  },
];

/** 위험분석 2단계에 넣을 값(테스트용 등기부 기준) */
const RISK_INPUTS = [
  { label: '주소', value: '파일 맨 위 도로명주소' },
  { label: '동·호', value: '비워 두기' },
  { label: '보증금', value: '1억 원' },
];

function FeatureTitle({ n, children }: { n: number; children: ReactNode }) {
  return (
    <h3 className="m-0 mb-3 flex items-center gap-2.5 text-lg font-extrabold">
      <span
        aria-hidden="true"
        className="grid size-8 flex-none place-items-center rounded-full bg-sea text-[15px] font-extrabold text-on-coral"
      >
        {n}
      </span>
      {children}
    </h3>
  );
}

/** titleId: 팝업이 제목으로 가리킬 id */
export function TestGuide({ titleId }: { titleId: string }) {
  return (
    <div className="grid gap-4">
      <div>
        <h2
          id={titleId}
          className="m-0 mb-2 text-[clamp(22px,3.4vw,28px)] font-extrabold tracking-tight break-keep"
        >
          <span className="text-coral-ink">3가지 주요 기능</span>은 꼭 테스트해 주세요!
        </h2>
        <p className="m-0 leading-relaxed text-mute break-keep">
          집을 구한다고 생각하고 <strong className="text-ink">평소 말투로</strong> 묻고,{' '}
          <strong className="text-ink">이어서 대화</strong>해 주세요.
          <br />
          대화 내용은 AI 답변 성능 향상에 사용한 뒤 폐기할 예정입니다.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {FEATURES.map((feature, i) => (
          <div key={feature.title} className={`rounded-2xl p-5 ${feature.tone}`}>
            <FeatureTitle n={i + 1}>{feature.title}</FeatureTitle>
            <ol className="m-0 grid list-decimal gap-1.5 pl-5 leading-relaxed break-keep marker:font-bold">
              {feature.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ol>
          </div>
        ))}

        <div className="rounded-2xl border-2 border-sea bg-surface p-5 md:col-span-2">
          <FeatureTitle n={3}>등기부등본 위험분석</FeatureTitle>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_1.25fr_1fr]">
            <div>
              <p className="m-0 mb-1 font-bold">1. 파일 올리기</p>
              <p className="m-0 leading-relaxed text-mute break-keep">
                위험분석 화면에서 테스트용 등기부를 골라 내려받아 올려 주세요.
              </p>
            </div>
            <div className="rounded-xl bg-coral-soft p-3.5">
              <p className="m-0 mb-2 font-bold">2. 주소, 보증금 넣기</p>
              <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
                {RISK_INPUTS.map((input) => (
                  <div key={input.label} className="contents">
                    <dt className="text-mute">{input.label}</dt>
                    <dd className="m-0 font-extrabold text-coral-ink">{input.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <div>
              <p className="m-0 mb-1 font-bold">3. 결과 보기</p>
              <p className="m-0 leading-relaxed text-mute break-keep">
                분석 결과가 이해하기 쉬운지 봐 주세요.
              </p>
            </div>
          </div>
          <p className="mt-4 mb-1 font-bold text-bad break-keep">
            실제 등기부는 올리지 말아 주세요. 테스트용 파일만 써 주세요.
          </p>
          <p className="m-0 text-sm text-mute break-keep">
            가짜 등기부라서 건물 용도, 주소 일치, 보증금 비율은 ‘확인 불가’로 나와요.
          </p>
        </div>
      </div>

      <p className="m-0 text-center leading-relaxed break-keep">
        평소 궁금했던 것도 마음껏 물어보시고, <strong>끝나면 설문에 꼭 참여해 주세요.</strong>
        <br />
        진행이 안 되면 어디서 막혔는지 설문에 적어 주세요. 감사합니다!
      </p>
    </div>
  );
}
