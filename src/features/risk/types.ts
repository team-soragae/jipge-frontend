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

/** GET /ai/v1/documents/{documentId} 응답. */
export interface RegistryDocument {
  status: string;
  fields: RegistryField[];
  warnings: string[];
  missingRequired: string[];
  issuedDateWarning: boolean;
  expiresAt: string;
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
