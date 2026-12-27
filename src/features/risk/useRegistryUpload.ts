import { useState } from 'react';
import { errorMessage } from '@/api/client';
import { useEventStream } from '@/hooks/useEventStream';
import { runEventsUrl } from '@/features/tools/toolsApi';
import { deleteDocument, fetchDocument, uploadDocument } from './riskApi';
import type { RegistryDocument, UploadAddress } from './types';

export type UploadPhase = 'idle' | 'reading' | 'review' | 'error';

/**
 * 등기부 업로드 → OCR 실행 SSE → 추출값 조회.
 * 업로드 응답은 runId만 주므로 실행 SSE(GET /ai/v1/runs/{runId}/events)로 OCR이 끝나길 기다린다.
 * OCR 실행의 done data 형식은 명세에 없다[확인]. done을 받으면 추출값을 조회한다.
 */
export function useRegistryUpload() {
  const [phase, setPhase] = useState<UploadPhase>('idle');
  const [statusText, setStatusText] = useState('');
  const [errorText, setErrorText] = useState<string | null>(null);
  const [documentId, setDocumentId] = useState<string | null>(null);
  const [registry, setRegistry] = useState<RegistryDocument | null>(null);
  const [eventsUrl, setEventsUrl] = useState<string | null>(null);

  const fail = (text: string) => {
    setEventsUrl(null);
    setPhase('error');
    setErrorText(text);
  };

  useEventStream<unknown>(eventsUrl, {
    onStatus: (data) => setStatusText(data.message),
    onDone: async () => {
      setEventsUrl(null);
      if (!documentId) return;
      try {
        setRegistry(await fetchDocument(documentId));
        setPhase('review');
      } catch (error) {
        fail(errorMessage(error));
      }
    },
    onError: (data) => fail(data.detail),
  });

  const upload = async (file: File, address: UploadAddress, deposit: number) => {
    setPhase('reading');
    setStatusText('등기부를 올리고 있어요');
    setErrorText(null);
    setRegistry(null);
    try {
      const accepted = await uploadDocument(file, address, deposit);
      setDocumentId(accepted.documentId);
      setEventsUrl(runEventsUrl(accepted.runId));
    } catch (error) {
      fail(errorMessage(error));
    }
  };

  /** 취소: 서버 원본·추출값을 지우고 처음으로 돌아간다(REQ-045). */
  const cancel = async () => {
    setEventsUrl(null);
    if (documentId) await deleteDocument(documentId).catch(() => undefined);
    setDocumentId(null);
    setRegistry(null);
    setErrorText(null);
    setPhase('idle');
  };

  return { phase, statusText, errorText, documentId, registry, upload, cancel };
}
