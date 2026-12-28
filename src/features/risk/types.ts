/** POST /ai/v1/documents 응답(202). */
export interface DocumentAccepted {
  documentId: string;
  runId: string;
  expiresAt: string;
}

/** 목록 항목 원소(OCR·위험분석 설계서 4.1). holder는 서버가 마스킹해서 준다. */
export interface RegistryEntry {
  rankNo: string;
  registeredAt: string;
  holder: string;
  holderType: 'PERSON' | 'CORPORATION';
  maxClaimKrw?: number;
}

/** 추출 항목 하나(OCR·위험분석 설계서 4.2). */
export interface RegistryField {
  key: string;
  value: string | number | RegistryEntry[] | null;
  source: 'PDF_TEXT' | 'OCR' | 'USER';
  status: 'EXTRACTED' | 'EMPTY' | 'EDITED';
}

/** 서류 상태(OCR·위험분석 설계서 2.1). EXPIRED는 조회하면 410이라 응답으로 오지 않는다. */
export type DocumentStatus =
  'EXTRACTING' | 'REVIEW' | 'ANALYZING' | 'ANALYZED' | 'FAILED' | 'CANCELLED';

/** FAILED 이유 코드(화면설계서 4.5, API 명세 오류 코드 표). */
export type DocumentFailureCode = 'NOT_REGISTRY_DOCUMENT' | 'OCR_FAILED' | 'RISK_ANALYSIS_FAILED';

/** GET /ai/v1/documents/{documentId} 응답. */
export interface RegistryDocument {
  status: DocumentStatus;
  fields: RegistryField[];
  warnings: string[];
  missingRequired: string[];
  issuedDateWarning: boolean;
  expiresAt: string;
  /** status가 FAILED일 때 이유(jipge-ai #121) */
  failureCode?: DocumentFailureCode | string | null;
}

/** 분석 진행 요청. 채팅 카드에서 누르면 대화와 입력 카드를 함께 보낸다(화면설계서 4.5). */
export interface AnalyzeTarget {
  conversationId: string;
  inputComponentId: string;
}

/** 추출 항목 이름(OCR·위험분석 설계서 4.1, 정책정의서 8절). */
export const FIELD_LABEL: Record<string, string> = {
  issuedDate: '발급일',
  uniqueNo: '부동산 고유번호',
  address: '주소',
  buildingUse: '건물 용도',
  exclusiveArea: '전용면적(㎡)',
  owners: '소유자',
  provisionalSeizures: '가압류',
  seizures: '압류',
  auctions: '경매개시결정',
  trusts: '신탁',
  provisionalRegistrations: '가등기',
  mortgages: '근저당',
  jeonseRights: '전세권',
  leaseRegistrations: '임차권등기',
};

/** GET /ai/v1/addresses 후보 하나(jipge-ai contract AddressCandidate). 코드 4개는 업로드 요청에 그대로 보낸다. */
export interface AddressCandidate {
  roadAddress: string;
  jibunAddress: string;
  buildingName: string;
  zipCode: string;
  /** 법정동코드 10자리 */
  admCd: string;
  /** 산 여부 0: 대지, 1: 산 */
  mtYn: string;
  /** 지번 본번 4자리 */
  bun: string;
  /** 지번 부번 4자리 */
  ji: string;
}

export interface AddressSearchResult {
  items: AddressCandidate[];
  totalCount: number;
  page: number;
}

/** 업로드할 때 함께 보내는 주소. 동·호는 선택이다. */
export interface UploadAddress {
  candidate: AddressCandidate;
  dong: string | null;
  ho: string | null;
}

/** 전체 등급(OCR·위험분석 설계서 7.3). 항목 결과는 여기에 UNKNOWN(확인 불가)이 더해진다. */
export type RiskLevel = 'NO_SIGNAL' | 'CHECK_NEEDED' | 'SIGNAL';

/** GET /api/v1/me/risk-analyses 항목(API 명세 88행, jipge-backend #54). */
export interface RiskHistoryItem {
  id: number;
  resultId: string;
  addressMasked: string;
  deposit: number;
  issuedDate: string | null;
  overallLevel: RiskLevel;
  createdAt: string;
}

export interface RiskHistoryPage {
  items: RiskHistoryItem[];
  nextCursor: string | null;
}

/** 보고서 항목 하나. 보고서는 analysis_results.output을 그대로 받아 snake_case다. */
export interface RiskReportFinding {
  code: string;
  level: RiskLevel | 'UNKNOWN';
  reason_code?: string;
}

/** GET /api/v1/me/risk-analyses/{id} 응답(API 명세 89행). report·confirmedData는 저장된 값 그대로다. */
export interface RiskHistoryDetail {
  id: number;
  addressMasked: string;
  deposit: number;
  issuedDate: string | null;
  overallLevel: RiskLevel;
  counts: { signal: number; checkNeeded: number; unknown: number };
  confirmedData: unknown;
  report: unknown;
  notice: string;
}
