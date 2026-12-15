import { useState, type ChangeEvent } from 'react';
import { PageContainer } from '@/components/layout/PageContainer';
import { Box } from '@/components/ui/Box';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Field, TextInput } from '@/components/ui/Field';
import { DevNotice } from '@/components/ui/Notice';
import { PageHeader } from '@/components/ui/PageHeader';
import { LoginRequired } from '@/features/auth/LoginRequired';
import { useMe } from '@/features/auth/useMe';

const MAX_FILE_BYTES = 10 * 1024 * 1024;
const ALLOWED_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];
const STEPS = ['기본 정보·업로드', '추출값 확인', '분석 진행', '보고서'];

/** 등기부만으로 확인할 수 없는 항목(REQ-044, 보고서 하단 고정) */
const LIMITS = ['선순위 임차인', '국세·지방세 체납', '위반건축물', '집주인 본인 확인'];

/**
 * S08 위험분석: 주소·보증금 입력 → 등기부 업로드 → 추출값 확인·수정 → "분석 진행" → 3단계 보고서.
 * 회원 전용(D-03). 화면 검사는 안내용이고 서버가 다시 검사한다.
 */
export function RiskPage() {
  const { isMember, isLoading } = useMe();
  const [fileError, setFileError] = useState<string | null>(null);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!ALLOWED_TYPES.includes(file.type)) {
      setFileError('지원하지 않는 파일 형식입니다. PDF, JPG, PNG 파일을 올려주세요.');
    } else if (file.size > MAX_FILE_BYTES) {
      setFileError('10MB 이하 파일만 올릴 수 있습니다.');
    } else {
      setFileError(null);
    }
  };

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
            {STEPS.map((step, i) => (
              <li
                key={step}
                className={`rounded-full border px-3 py-1 text-[13px] font-semibold ${
                  i === 0 ? 'border-coral bg-coral-soft text-coral-ink' : 'border-line text-mute'
                }`}
              >
                {i + 1}. {step}
              </li>
            ))}
          </ol>
          <DevNotice>
            서버 연결 전: 업로드(POST /ai/v1/documents)·추출·분석은 AI 서버 연동 후 붙여요.
          </DevNotice>
          <div className="grid items-start gap-5 md:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
            <Box tone="sand">
              <form className="grid gap-3" onSubmit={(e) => e.preventDefault()}>
                <Field label="주소">
                  <TextInput placeholder="예: 서울 마포구 ○○로 12, 302호" />
                </Field>
                <Field label="보증금(원)">
                  <TextInput inputMode="numeric" placeholder="예: 100,000,000" />
                </Field>
                <Field label="등기부등본 (PDF, JPG, PNG · 10MB 이하)">
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={handleFileChange}
                    className="rounded-[10px] border-[1.5px] border-dashed border-line bg-white p-4 text-sm font-normal"
                  />
                </Field>
                {fileError && (
                  <p role="alert" className="m-0 text-sm font-semibold text-bad">
                    {fileError}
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
                <Button type="submit" variant="primary" disabled>
                  업로드하고 읽기
                </Button>
              </form>
            </Box>
            <div className="grid gap-4">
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
