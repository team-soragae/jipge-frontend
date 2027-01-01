/**
 * 외부 테스트 모드(1차 staging-1, 2차 staging-2).
 * 코드는 dev에 두고 평소에는 꺼 둔다. 테스트 브랜치에서만 TEST_MODE_ON을 true로 바꾼다.
 * 로컬에서 확인할 때는 .env.local에 VITE_TEST_MODE=true를 넣는다(npm run dev, dev:mock 모두).
 *
 * 켜지면: 비회원은 로그인 화면으로 보내고, 대화 삭제 버튼을 숨기고, 동의 화면에 대화 수집 동의를 더하고,
 * 탈퇴 안내 문구를 테스트 정책으로 바꾸고, 헤더에 설문 버튼을 보여 준다.
 */
const TEST_MODE_ON = false;

export const IS_TEST_MODE = TEST_MODE_ON || import.meta.env.VITE_TEST_MODE === 'true';

/** 테스트 설문(구글 폼) */
export const TEST_SURVEY_URL =
  'https://docs.google.com/forms/d/e/1FAIpQLSd16NFyR_eyzb4tdUSzw9mcsv84aqaZaBf1LBY5-gkgkVFPsA/viewform';

/**
 * 화면에 보이는 테스트 안내 문구. 지금은 임시 글이고, 최종 문구는 용현이 따로 정해서 바꾼다.
 */
export const TEST_COPY = {
  /** 로그인 화면 안내 */
  noticeTitle: '집게 외부 테스트에 오신 걸 환영해요',
  noticeBody: [
    '(임시 문구) 테스트 기간에는 구글 로그인한 분만 이용할 수 있어요.',
    '(임시 문구) 테스트 중 나눈 대화는 AI 개선을 위해 수집하고, 테스트가 끝나면 2주 보관 뒤 삭제해요.',
    '(임시 문구) 이용해 보신 뒤 설문에 참여해 주시면 큰 도움이 돼요.',
  ],
  /** 동의 화면에 더하는 필수 동의(서버 약관에 생기면 그쪽으로 바꾼다) */
  collectLabel: '[필수] 테스트 대화 수집·이용 동의',
  collectDetail: [
    '(임시 문구) 수집 항목: 테스트 기간의 채팅 질문과 답변',
    '(임시 문구) 이용 목적: AI 답변 품질 개선',
    '(임시 문구) 보관 기간: 테스트 종료 후 2주 보관 뒤 삭제',
  ],
  collectRequired: '테스트 대화 수집에 동의해야 이용할 수 있어요.',
  /** 마이페이지 탈퇴 확인 문구 */
  withdrawConfirm:
    '(임시 문구) 탈퇴하면 프로필, 소득·자산, 핀한 카드, 위험분석 이력이 삭제돼요. 테스트 기간의 대화 기록은 서비스 개선을 위해 2주 보관한 뒤 삭제해요. 탈퇴할까요?',
  /** 헤더 설문 버튼 */
  surveyButton: '테스트 설문',
} as const;
