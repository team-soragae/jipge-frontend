import { useState, type ChangeEvent, type FormEvent } from 'react';
import { PageContainer } from '@/components/layout/PageContainer';
import { Box } from '@/components/ui/Box';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Field, TextInput } from '@/components/ui/Field';
import { MockNotice } from '@/components/ui/Notice';
import { PageHeader } from '@/components/ui/PageHeader';
import { LoginRequired } from '@/features/auth/LoginRequired';
import { useMe } from '@/features/auth/useMe';
import { AddressSearch } from '@/features/risk/AddressSearch';
import { ExtractedFields } from '@/features/risk/ExtractedFields';
import { analyzeDocument } from '@/features/risk/riskApi';
import { FIELD_LABEL, type AddressCandidate } from '@/features/risk/types';
import { useRegistryUpload } from '@/features/risk/useRegistryUpload';
import { toNumber, toText } from '@/features/tools/formValues';
import { ToolRunResult } from '@/features/tools/ToolRunResult';
import { useToolRun } from '@/features/tools/useToolRun';

const MAX_FILE_BYTES = 10 * 1024 * 1024;
const ALLOWED_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];
const STEPS = ['기본 정보·업로드', '추출값 확인', '분석 진행', '보고서'];

/** 등기부만으로 확인할 수 없는 항목(REQ-044, 보고서 하단 고정) */
const LIMITS = ['선순위 임차인', '국세·지방세 체납', '위반건축물', '집주인 본인 확인'];

/**
 * S08 위험분석: 주소·보증금 입력 → 등기부 업로드 → 추출값 확인 → "분석 진행" → 3단계 보고서.
 * 회원 전용(D-03). 화면 검사는 안내용이고 서버가 다시 검사한다.
 * M1: 추출값은 보기만 한다(수정 PUT …/fields는 다음 단계). 보고서는 결과 카드(fallbackText)로 보여 준다.
 */
export function RiskPage() {
  const { isMember, isLoading } = useMe();
  const [file, setFile] = useState<File | null>(null);
  const [address, setAddress] = useState<AddressCandidate | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const upload = useRegistryUpload();
  const analysis = useToolRun();

  const step =
    analysis.phase === 'done'
      ? 3
      : analysis.phase !== 'idle'
        ? 2
        : upload.phase === 'review'
          ? 1
          : 0;
  const isBusy = upload.phase === 'reading' || analysis.isRunning;

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files?.[0] ?? null;
    setFile(null);
    if (!picked) return;
    if (!ALLOWED_TYPES.includes(picked.type)) {
      setFileError('지원하지 않는 파일 형식입니다. PDF, JPG, PNG 파일을 올려주세요.');
    } else if (picked.size > MAX_FILE_BYTES) {
      setFileError('10MB 이하 파일만 올릴 수 있습니다.');
    } else {
      setFileError(null);
      setFile(picked);
    }
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isBusy) return;
    const form = new FormData(e.currentTarget);
    const deposit = toNumber(form.get('deposit'));
    if (!address || deposit === null || !file) {
      setFormError('주소를 찾아 고르고, 보증금과 등기부등본 파일을 넣어주세요.');
      return;
    }
    setFormError(null);
    analysis.reset();
    void upload.upload(
      file,
      { candidate: address, dong: toText(form.get('dong')), ho: toText(form.get('ho')) },
      deposit,
    );
  };

  const handleAnalyze = () => {
    const { documentId } = upload;
    if (!documentId || analysis.isRunning) return;
    void analysis.start(() => analyzeDocument(documentId));
  };

  const handleCancel = () => {
    analysis.reset();
    void upload.cancel();
  };

  const missingRequired = upload.registry?.missingRequired ?? [];

  return (
    <PageContainer>
      <PageHeader
        title="계약 전 위험분석"
        description="등기부등본을 올리면 주요 항목을 읽고, 확인을 마친 뒤 위험 신호를 알려드려요."
      />
      {!isLoading && !isMember ? (
        <LoginRequired feature="위험분석" />
      ) : (
        <>
          <ol className="mb-5 flex list-none flex-wrap gap-1.5 p-0">
            {STEPS.map((label, i) => (
              <li
                key={label}
                aria-current={i === step ? 'step' : undefined}
                className={`rounded-full border px-3 py-1 text-[13px] font-semibold ${
                  i === step ? 'border-coral bg-coral-soft text-coral-ink' : 'border-line text-mute'
                }`}
              >
                {i + 1}. {label}
              </li>
            ))}
          </ol>
          <MockNotice />
          <div className="grid items-start gap-5 md:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
            <Box tone="sand">
              <form className="grid gap-3" onSubmit={handleSubmit}>
                {/* 버튼이 여러 개라 Field(label)로 감싸지 않는다. label 글자를 누르면 첫 버튼이 눌린다. */}
                <div className="grid gap-1 text-[13px] font-semibold text-mute">
                  주소
                  <AddressSearch selected={address} onSelect={setAddress} disabled={isBusy} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="동 (선택)">
                    <TextInput name="dong" maxLength={20} placeholder="예: 101" />
                  </Field>
                  <Field label="호 (선택)">
                    <TextInput name="ho" maxLength={20} placeholder="예: 302" />
                  </Field>
                </div>
                <Field label="보증금(원)">
                  <TextInput name="deposit" inputMode="numeric" placeholder="예: 100,000,000" />
                </Field>
                <Field label="등기부등본 (PDF, JPG, PNG · 10MB 이하)">
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={handleFileChange}
                    className="rounded-[10px] border-[1.5px] border-dashed border-line bg-white p-4 text-sm font-normal"
                  />
                </Field>
                {(fileError || formError) && (
                  <p role="alert" className="m-0 text-sm font-semibold text-bad">
                    {fileError ?? formError}
                  </p>
                )}
                <p className="m-0 text-[13px] text-mute">
                  등기부등본이 없나요?{' '}
                  <a
                    href="https://www.iros.go.kr"
                    target="_blank"
                    rel="noreferrer"
                    className="font-semibold text-coral-ink"
                  >
                    인터넷등기소에서 발급하기
                  </a>
                </p>
                <p className="m-0 text-[13px] text-mute">
                  원본 서류는 분석 후 바로 삭제하고 보관하지 않아요.
                </p>
                <Button type="submit" variant="primary" disabled={isBusy || !file || !address}>
                  {upload.phase === 'reading' ? '읽고 있어요' : '업로드하고 읽기'}
                </Button>
              </form>
            </Box>
            <div className="grid gap-4">
              {upload.phase === 'reading' && (
                <p role="status" className="m-0 rounded-2xl bg-sand px-4 py-3 text-sm text-mute">
                  {upload.statusText || '등기부를 읽고 있어요'}
                </p>
              )}
              {upload.phase === 'error' && (
                <p
                  role="alert"
                  className="m-0 rounded-2xl bg-sand px-4 py-3 text-sm font-semibold text-bad"
                >
                  {upload.errorText}
                </p>
              )}
              {upload.phase === 'review' && upload.registry && (
                <Box>
                  <h2 className="m-0 mb-1 text-base font-bold">읽은 내용을 확인해 주세요</h2>
                  <p className="mt-0 mb-3 text-[13px] text-mute">
                    등기부와 다르면 분석 전에 알려주세요. 원본은 1시간 안에 지워져요.
                  </p>
                  <ExtractedFields fields={upload.registry.fields} />
                  {upload.registry.issuedDateWarning && (
                    <p className="mt-3 mb-0 text-[13px] font-semibold text-warn">
                      발급일이 1개월을 넘었어요. 최신 등기부로 다시 확인하는 걸 권해요.
                    </p>
                  )}
                  {missingRequired.length > 0 && (
                    <p className="mt-3 mb-0 text-[13px] font-semibold text-bad">
                      필수 항목이 비어 있어요:{' '}
                      {missingRequired.map((k) => FIELD_LABEL[k] ?? k).join(', ')}
                    </p>
                  )}
                  <div className="mt-4 flex gap-2">
                    <Button
                      variant="primary"
                      onClick={handleAnalyze}
                      disabled={analysis.isRunning || missingRequired.length > 0}
                    >
                      {analysis.isRunning ? '분석하고 있어요' : '분석 진행'}
                    </Button>
                    <Button onClick={handleCancel} disabled={analysis.isRunning}>
                      취소
                    </Button>
                  </div>
                </Box>
              )}
              {analysis.phase !== 'idle' && <ToolRunResult {...analysis} idle={null} />}
              <Box>
                <h2 className="m-0 mb-2 text-base font-bold">결과는 3단계로 알려드려요</h2>
                <ul className="m-0 grid gap-1.5 p-0 text-sm">
                  <li className="list-none">
                    <span className="font-bold text-ok">위험 신호 없음</span>
                  </li>
                  <li className="list-none">
                    <span className="font-bold text-warn">확인 필요</span>
                  </li>
                  <li className="list-none">
                    <span className="font-bold text-bad">위험 신호 있음</span>
                  </li>
                </ul>
                <p className="mt-3 mb-1 text-[13px] font-semibold text-mute">
                  등기부만으로 확인할 수 없는 항목
                </p>
                <p className="m-0 text-[13px] text-mute">{LIMITS.join(' · ')}</p>
                <p className="mt-3 mb-0 text-xs text-mute">법률·금융 전문 판단이 아니에요.</p>
              </Box>
              <div>
                <h2 className="m-0 mb-2 text-sm font-bold text-mute">내 위험분석 이력</h2>
                <EmptyState>아직 분석한 이력이 없어요.</EmptyState>
              </div>
            </div>
          </div>
        </>
      )}
    </PageContainer>
  );
}
