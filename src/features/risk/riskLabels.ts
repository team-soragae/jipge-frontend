import type { DocumentFailureCode, RiskLevel } from './types';

/** FAILED 이유별 안내. 문구는 API 명세 오류 코드 표를 따른다(화면설계서 4.5 "추출·분석 실패 안내"). */
export const FAILURE_TEXT: Record<DocumentFailureCode, string> = {
  NOT_REGISTRY_DOCUMENT: '등기부등본(등기사항전부증명서)이 아닌 것 같아요. 다시 올려주세요.',
  OCR_FAILED: '서류를 읽지 못했어요. 밝은 곳에서 평평하게 찍거나 PDF로 올려주세요.',
  RISK_ANALYSIS_FAILED: '분석을 완료하지 못했습니다. 잠시 후 다시 시도해주세요.',
};

export const failureText = (code: string | null | undefined): string =>
  (code && FAILURE_TEXT[code as DocumentFailureCode]) ||
  '서류를 처리하지 못했어요. 다시 올려주세요.';

/** 전체 등급 문구(OCR·위험분석 설계서 7.3). "안전"이라는 말은 쓰지 않는다(D-22). */
export const RISK_LEVEL_LABEL: Record<RiskLevel | 'UNKNOWN', string> = {
  NO_SIGNAL: '위험 신호 없음',
  CHECK_NEEDED: '확인 필요',
  SIGNAL: '위험 신호 있음',
  UNKNOWN: '확인 불가',
};

export const RISK_LEVEL_TONE: Record<RiskLevel | 'UNKNOWN', string> = {
  NO_SIGNAL: 'text-ok',
  CHECK_NEEDED: 'text-warn',
  SIGNAL: 'text-bad',
  UNKNOWN: 'text-mute',
};

/** 항목 이름(OCR·위험분석 설계서 7.2). 모르는 코드는 코드 그대로 보여 준다. */
export const FINDING_LABEL: Record<string, string> = {
  AUCTION: '경매개시결정',
  SEIZURE: '압류',
  PROVISIONAL_SEIZURE: '가압류',
  PROVISIONAL_REGISTRATION: '가등기',
  LEASE_REGISTRATION: '임차권등기',
  TRUST: '신탁',
  MORTGAGE: '근저당',
  JEONSE_RIGHT: '전세권',
  DEPOSIT_RATIO: '보증금 비율',
  BUILDING_USE: '건축물 용도',
  ADDRESS_MATCH: '등기부 주소 일치',
};
