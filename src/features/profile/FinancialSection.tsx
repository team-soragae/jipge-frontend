import { useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { errorMessage } from '@/api/client';
import { Box } from '@/components/ui/Box';
import { Button } from '@/components/ui/Button';
import { ConfirmBox } from '@/components/ui/ConfirmBox';
import { Field, TextInput } from '@/components/ui/Field';
import { revokeConsent, submitConsents } from '@/features/auth/authApi';
import type { Terms } from '@/features/auth/types';
import { toNumber } from '@/features/tools/formValues';
import { deleteFinancial, saveProfile } from './profileApi';
import { formatKrw, INVALID_INPUT_MESSAGE } from './profileForm';
import type { Profile } from './types';

type Mode = 'view' | 'consent' | 'edit';
type Confirm = 'delete' | 'revoke' | null;

interface FinancialSectionProps {
  profile: Profile;
  /** GET /api/v1/terms의 SENSITIVE 약관. 서버에 아직 없으면 null */
  sensitiveTerms: Terms | null;
}

/** 0 이상의 정수 금액. 비우면 null, 잘못 입력하면 undefined */
function readMoney(raw: FormDataEntryValue | null): number | null | undefined {
  const value = toNumber(raw);
  if (value === null) return typeof raw === 'string' && raw.trim() ? undefined : null;
  return Number.isInteger(value) && value >= 0 ? value : undefined;
}

/**
 * 마이페이지 소득·자산(REQ-008, D-18, 정책정의서 2절).
 * - 처음 저장할 때 민감정보 동의를 받는다: POST /api/v1/me/consents [{ SENSITIVE termsId, agreed: true }]
 * - 입력·수정: PUT /api/v1/me/profile { income, assets } (동의 없으면 403 SENSITIVE_CONSENT_REQUIRED)
 * - 삭제: DELETE /api/v1/me/profile/financial
 * - 동의 철회: DELETE /api/v1/me/consents/{termsId} → 소득·자산도 삭제된다
 */
export function FinancialSection({ profile, sensitiveTerms }: FinancialSectionProps) {
  const queryClient = useQueryClient();
  const [mode, setMode] = useState<Mode>('view');
  const [confirm, setConfirm] = useState<Confirm>(null);
  const [isAgreed, setIsAgreed] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['profile'] });
  const onError = (error: unknown) => {
    setErrorText(errorMessage(error));
    void refresh();
  };

  const agree = useMutation({
    mutationFn: (termsId: number) => submitConsents([{ termsId, agreed: true }]),
    onSuccess: async () => {
      await refresh();
      setMode('edit');
    },
    onError,
  });
  const save = useMutation({
    mutationFn: (values: { income: number | null; assets: number | null }) =>
      saveProfile(values, profile.version),
    onSuccess: async () => {
      await refresh();
      setMode('view');
    },
    onError,
  });
  const remove = useMutation({
    mutationFn: (kind: Exclude<Confirm, null>) =>
      kind === 'revoke' && sensitiveTerms ? revokeConsent(sensitiveTerms.id) : deleteFinancial(),
    onSuccess: async () => {
      await refresh();
      setConfirm(null);
    },
    onError,
  });

  const hasValue = profile.income !== null || profile.assets !== null;

  const handleSave = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const income = readMoney(form.get('income'));
    const assets = readMoney(form.get('assets'));
    if (income === undefined || assets === undefined) return setErrorText(INVALID_INPUT_MESSAGE);
    setErrorText(null);
    save.mutate({ income, assets });
  };

  const handleStart = () => {
    setErrorText(null);
    setMode(profile.sensitiveConsent ? 'edit' : 'consent');
  };

  return (
    <Box tone="sand">
      <h2 className="m-0 mb-1.5 text-lg font-bold">소득·자산</h2>
      <p className="mt-0 mb-3 text-sm text-mute">
        민감정보 동의 후 암호화해 저장해요. 언제든 삭제할 수 있어요.
      </p>

      {mode === 'view' && (
        <>
          {profile.sensitiveConsent && (
            <dl className="m-0 mb-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
              <dt className="text-mute">월 소득</dt>
              <dd className="m-0">
                {formatKrw(profile.income) ?? <span className="text-mute">미입력</span>}
              </dd>
              <dt className="text-mute">총자산</dt>
              <dd className="m-0">
                {formatKrw(profile.assets) ?? <span className="text-mute">미입력</span>}
              </dd>
            </dl>
          )}
          <div className="flex flex-wrap gap-x-4">
            <Button variant="link" onClick={handleStart}>
              {hasValue ? '수정하기' : '입력하기'}
            </Button>
            {hasValue && (
              <Button variant="link" className="text-mute" onClick={() => setConfirm('delete')}>
                삭제하기
              </Button>
            )}
            {profile.sensitiveConsent && sensitiveTerms && (
              <Button variant="link" className="text-mute" onClick={() => setConfirm('revoke')}>
                동의 철회
              </Button>
            )}
          </div>
          {confirm && (
            <ConfirmBox
              confirmLabel={confirm === 'delete' ? '삭제하기' : '철회하기'}
              isPending={remove.isPending}
              onConfirm={() => remove.mutate(confirm)}
              onCancel={() => setConfirm(null)}
            >
              {confirm === 'delete'
                ? '저장한 소득·자산을 삭제할까요? 삭제하면 되돌릴 수 없어요.'
                : '민감정보 동의를 철회할까요? 철회하면 저장한 소득·자산도 함께 삭제돼요.'}
            </ConfirmBox>
          )}
        </>
      )}

      {mode === 'consent' && (
        <div className="grid gap-2.5">
          {sensitiveTerms ? (
            <>
              <label className="flex items-center gap-2.5 text-sm">
                <input
                  type="checkbox"
                  className="size-5 accent-coral"
                  checked={isAgreed}
                  onChange={(e) => setIsAgreed(e.target.checked)}
                />
                <span className="flex-1">[선택] 민감정보(소득·자산) 수집·이용 동의</span>
                {sensitiveTerms.contentUrl && (
                  <a
                    href={sensitiveTerms.contentUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-mute underline"
                  >
                    보기
                  </a>
                )}
              </label>
              <p className="m-0 text-[13px] text-mute">
                동의하지 않으면 소득·자산을 저장하지 않아요. 지원정책 판정 때 그때그때 입력할 수
                있어요.
              </p>
            </>
          ) : (
            <p className="m-0 text-sm text-mute">민감정보 동의 항목을 준비하고 있어요.</p>
          )}
          <div className="flex gap-2">
            <Button
              variant="primary"
              disabled={!sensitiveTerms || !isAgreed || agree.isPending}
              onClick={() => sensitiveTerms && agree.mutate(sensitiveTerms.id)}
            >
              동의하고 입력
            </Button>
            <Button onClick={() => setMode('view')} disabled={agree.isPending}>
              취소
            </Button>
          </div>
        </div>
      )}

      {mode === 'edit' && (
        <form key={profile.version} className="grid gap-3" onSubmit={handleSave} noValidate>
          <div className="grid grid-cols-2 gap-3 max-sm:grid-cols-1">
            <Field label="월 소득(원)">
              <TextInput
                name="income"
                inputMode="numeric"
                placeholder="예: 2,500,000"
                defaultValue={profile.income ?? ''}
              />
            </Field>
            <Field label="총자산(원)">
              <TextInput
                name="assets"
                inputMode="numeric"
                placeholder="예: 30,000,000"
                defaultValue={profile.assets ?? ''}
              />
            </Field>
          </div>
          <div className="flex gap-2">
            <Button type="submit" variant="primary" disabled={save.isPending}>
              {save.isPending ? '저장하고 있어요' : '저장'}
            </Button>
            <Button onClick={() => setMode('view')} disabled={save.isPending}>
              취소
            </Button>
          </div>
        </form>
      )}

      {errorText && (
        <p role="alert" className="mt-2 mb-0 text-sm font-semibold text-bad">
          {errorText}
        </p>
      )}
    </Box>
  );
}
