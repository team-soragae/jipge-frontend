/**
 * 외부 테스트 모드(1차 staging-1, 2차 staging-2).
 * 코드는 dev에 두고 평소에는 꺼 둔다. 테스트 브랜치에서만 TEST_MODE_ON을 true로 바꾼다.
 * 로컬에서 확인할 때는 .env.local에 VITE_TEST_MODE=true를 넣는다(npm run dev, dev:mock 모두).
 *
 * 켜지면: 비회원은 로그인 화면으로 보내 로그인 안내 블럭으로 화면을 덮고(TestLoginOverlay),
 * 로그인 후 첫 화면에 3가지 기능 안내 팝업을 한 번 띄우고(TestNoticePopup),
 * 채팅 소라게가 체크리스트를 말풍선으로 말하게 하고(TestCrabGuide), 대화 삭제 버튼을 숨기고,
 * 동의 화면에 대화 수집 동의를 더하고, 탈퇴 안내 문구를 테스트 정책으로 바꾸고, 헤더에 설문 버튼을 보여 준다.
 */
const TEST_MODE_ON = false;

export const IS_TEST_MODE = TEST_MODE_ON || import.meta.env.VITE_TEST_MODE === 'true';

/** 테스트 설문(구글 폼) */
export const TEST_SURVEY_URL =
  'https://docs.google.com/forms/d/e/1FAIpQLSd16NFyR_eyzb4tdUSzw9mcsv84aqaZaBf1LBY5-gkgkVFPsA/viewform';

/** 테스트 대화를 성능 개선에 쓰고 폐기하는 날(가입 동의·탈퇴 안내에 같은 날짜를 쓴다) */
const TEST_DATA_UNTIL = '2027년 1월 15일';

/** 화면에 보이는 테스트 안내 문구 */
export const TEST_COPY = {
  /** 동의 화면에 더하는 필수 동의(서버 약관에 생기면 그쪽으로 바꾼다) */
  collectLabel: '[필수] 테스트 대화 수집·이용 동의',
  collectDetail: [
    '수집 항목: 테스트 기간의 채팅 질문과 답변',
    '이용 목적: AI 답변 성능 개선',
    `보관 기간: ${TEST_DATA_UNTIL}까지 이용한 뒤 폐기`,
  ],
  collectRequired: '테스트 대화 수집에 동의해야 이용할 수 있어요.',
  /** 마이페이지 탈퇴 안내(탈퇴하기 전에 보여 준다) */
  withdrawTitle: '탈퇴하기 전에 확인해 주세요',
  withdrawLines: [
    '계정은 바로 탈퇴돼요. 프로필, 소득·자산, 핀한 카드, 위험분석 이력이 삭제되고 복구할 수 없어요.',
    `테스트 기간에 나눈 대화 내용은 AI 성능 개선을 위해 ${TEST_DATA_UNTIL}까지만 이용한 뒤 폐기해요.`,
  ],
  withdrawQuestion: '탈퇴할까요?',
  /** 설문 버튼(헤더·사이드바·체크리스트 전체 보기) */
  surveyButton: '설문하러 가기',
} as const;
