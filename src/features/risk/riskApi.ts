import { http } from '@/api/client';
import type { DocumentAccepted, RegistryDocument } from './types';

/** 등기부 업로드 + OCR 시작(회원 전용, 202). 원본은 임시 저장소에 1시간만 둔다(REQ-039·040). */
export async function uploadDocument(
  file: File,
  address: string,
  deposit: number,
): Promise<DocumentAccepted> {
  const form = new FormData();
  form.append('file', file);
  form.append('address', address);
  form.append('deposit', String(deposit));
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

/** 취소. 원본·추출값을 바로 지운다(REQ-045). */
export async function deleteDocument(documentId: string): Promise<void> {
  await http.delete(`/ai/v1/documents/${encodeURIComponent(documentId)}`);
}
