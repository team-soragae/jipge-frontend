import { http } from '@/api/client';
import type {
  AddressSearchResult,
  DocumentAccepted,
  RegistryDocument,
  UploadAddress,
} from './types';

/** 위험분석 주소 검색(회원 전용). keyword는 2~80자. 도로명주소 API를 AI 서버가 대신 부른다. */
export async function searchAddresses(keyword: string, page = 1): Promise<AddressSearchResult> {
  const { data } = await http.get<AddressSearchResult>('/ai/v1/addresses', {
    params: { keyword, page, size: 10 },
  });
  return data;
}

/** 후보 → 화면·서버에 남길 표시용 주소. 동·호가 있으면 붙인다. */
export function displayAddress({ candidate, dong, ho }: UploadAddress): string {
  const unit = [dong && `${dong}동`, ho && `${ho}호`].filter(Boolean).join(' ');
  return [candidate.roadAddress, candidate.buildingName, unit].filter(Boolean).join(' ');
}

/**
 * 등기부 업로드 + OCR 시작(회원 전용, 202). 원본은 임시 저장소에 1시간만 둔다(REQ-039·040).
 * 주소 코드 4개(admCd·mtYn·bun·ji)는 필수다. 주소 검색에서 고른 후보 값을 그대로 보낸다(jipge-ai #126).
 */
export async function uploadDocument(
  file: File,
  address: UploadAddress,
  deposit: number,
): Promise<DocumentAccepted> {
  const { candidate, dong, ho } = address;
  const form = new FormData();
  form.append('file', file);
  form.append('address', displayAddress(address));
  form.append('deposit', String(deposit));
  form.append('admCd', candidate.admCd);
  form.append('mtYn', candidate.mtYn);
  form.append('bun', candidate.bun);
  form.append('ji', candidate.ji);
  if (dong) form.append('dong', dong);
  if (ho) form.append('ho', ho);
  const { data } = await http.post<DocumentAccepted>('/ai/v1/documents', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
}

/** 추출 결과. 만료되면 410 DOCUMENT_EXPIRED(REQ-040·041). */
export async function fetchDocument(documentId: string): Promise<RegistryDocument> {
  const { data } = await http.get<RegistryDocument>(
    `/ai/v1/documents/${encodeURIComponent(documentId)}`,
  );
  return data;
}

/** "분석 진행". 필수 항목이 없으면 422 REQUIRED_FIELDS_MISSING(REQ-042·043). */
export async function analyzeDocument(documentId: string): Promise<{ runId: string }> {
  const { data } = await http.post<{ runId: string }>(
    `/ai/v1/documents/${encodeURIComponent(documentId)}/analyze`,
    {},
  );
  return data;
}

/** 취소. 원본·추출값을 바로 지운다(REQ-045). 204, 분석 중이면 409 DOCUMENT_NOT_EDITABLE. */
export async function deleteDocument(documentId: string): Promise<void> {
  await http.delete(`/ai/v1/documents/${encodeURIComponent(documentId)}`);
}
