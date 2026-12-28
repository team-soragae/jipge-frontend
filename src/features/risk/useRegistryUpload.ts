import { useState } from 'react';
import { errorMessage, toProblem } from '@/api/client';
import { useEventStream } from '@/hooks/useEventStream';
import { runEventsUrl } from '@/features/tools/toolsApi';
import { deleteDocument, fetchDocument, uploadDocument } from './riskApi';
import { failureText } from './riskLabels';
import type { RegistryDocument, UploadAddress } from './types';

export type UploadPhase = 'idle' | 'reading' | 'review' | 'error';

/**
 * 등기부 업로드 → OCR 실행 SSE → 추출값 조회.
 * 업로드 응답은 runId만 주므로 실행 SSE(GET /ai/v1/runs/{runId}/events)로 OCR이 끝나길 기다린다.
 * OCR 실행의 done data 형식은 명세에 없다[확인]. done을 받으면 추출값을 조회한다.
 * - status FAILED면 이유 코드(failureCode)별 문구로 다시 올리게 한다(화면설계서 4.5).
 * - 1시간이 지나 410 DOCUMENT_EXPIRED면 서버 문구("다시 올려주세요")를 그대로 보여 준다.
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
        const doc = await fetchDocument(documentId);
        if (doc.status === 'FAILED') {
          // 원본은 이미 지워졌다. 새로 올리게 문서 id를 버린다.
          setDocumentId(null);
          fail(failureText(doc.failureCode));
          return;
        }
        setRegistry(doc);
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

  /**
   * 취소: 서버 원본·추출값을 지우고 처음으로 돌아간다(REQ-045). 204.
   * 분석 중이면 409 DOCUMENT_NOT_EDITABLE이라 지우지 않고 문구만 보여 준다.
   * 이미 없거나 만료된 서류(404·410)는 지워진 것과 같으니 처음으로 돌아간다.
   */
  const cancel = async (): Promise<boolean> => {
    if (documentId) {
      try {
        await deleteDocument(documentId);
      } catch (error) {
        if (toProblem(error)?.status === 409) {
          setErrorText(errorMessage(error));
          return false;
        }
      }
    }
    setEventsUrl(null);
    setDocumentId(null);
    setRegistry(null);
    setErrorText(null);
    setPhase('idle');
    return true;
  };

  /** 서버 호출 없이 처음으로. 분석이 실패하면 원본이 이미 지워져 있어 새로 올리게 한다. */
  const reset = () => {
    setEventsUrl(null);
    setDocumentId(null);
    setRegistry(null);
    setErrorText(null);
    setPhase('idle');
  };

  return { phase, statusText, errorText, documentId, registry, upload, cancel, reset };
}
