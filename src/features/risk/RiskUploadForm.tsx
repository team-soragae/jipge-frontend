import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { Field, TextInput } from '@/components/ui/Field';
import { toNumber, toText } from '@/features/tools/formValues';
import { AddressSearch } from './AddressSearch';
import type { AddressCandidate, UploadAddress } from './types';

const MAX_FILE_BYTES = 10 * 1024 * 1024;
const ALLOWED_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];

interface RiskUploadFormProps {
  isBusy: boolean;
  isReading: boolean;
  onSubmit: (file: File, address: UploadAddress, deposit: number) => void;
}

/**
 * 위험분석 입력 폼: 주소 검색 후 선택 + 동·호, 보증금, 등기부 파일(REQ-039).
 * S08 탭과 채팅 위험분석 카드가 같이 쓴다. 화면 검사는 안내용이고 서버가 다시 검사한다.
 */
export function RiskUploadForm({ isBusy, isReading, onSubmit }: RiskUploadFormProps) {
  const [file, setFile] = useState<File | null>(null);
  const [address, setAddress] = useState<AddressCandidate | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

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
    onSubmit(
      file,
      { candidate: address, dong: toText(form.get('dong')), ho: toText(form.get('ho')) },
      deposit,
    );
  };

  return (
    <form className="grid grid-cols-1 gap-3" onSubmit={handleSubmit}>
      {/* 버튼이 여러 개라 Field(label)로 감싸지 않는다. label 글자를 누르면 첫 버튼이 눌린다. */}
      <div className="grid gap-1 text-[13px] font-semibold text-mute">
        주소
        <AddressSearch selected={address} onSelect={setAddress} disabled={isBusy} />
      </div>
      <div className="grid grid-cols-2 gap-3 max-sm:grid-cols-1">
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
          className="w-full min-w-0 rounded-[10px] border-[1.5px] border-dashed border-line bg-surface p-4 text-sm font-normal"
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
        {isReading ? '읽고 있어요' : '업로드하고 읽기'}
      </Button>
    </form>
  );
}
