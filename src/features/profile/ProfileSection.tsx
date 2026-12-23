import { useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { errorMessage, toProblem } from '@/api/client';
import { Box } from '@/components/ui/Box';
import { Button } from '@/components/ui/Button';
import { seoulDistrictName } from '@/constants/seoulDistricts';
import { BasicProfileInputs } from './BasicProfileInputs';
import { saveProfile } from './profileApi';
import { formatKrw, INVALID_INPUT_MESSAGE, readBasicFields } from './profileForm';
import type { BasicProfileFields, Profile } from './types';

const VERSION_CONFLICT_MESSAGE = '프로필이 방금 바뀌었어요. 다시 불러올게요.';

/** 보기 모드에서 보여 줄 값. 지역 이름은 서버 이름을 먼저 쓰고, 없으면 코드로 찾는다. */
function rows(p: Profile): [string, string | null][] {
  return [
    ['희망 지역', p.regionName ?? seoulDistrictName(p.regionCode)],
    ['보증금 상한', formatKrw(p.depositMax)],
    ['월세 상한', formatKrw(p.monthlyRentMax)],
    ['관리비 상한', formatKrw(p.maintenanceFeeMax)],
    ['출생연도', p.birthYear === null ? null : `${p.birthYear}년`],
    ['현재 거주지', p.residenceName ?? seoulDistrictName(p.residenceCode)],
    ['가구원 수', p.householdSize === null ? null : `${p.householdSize}명`],
  ];
}

/**
 * 마이페이지 주거 프로필 기본 정보(REQ-008). 보기 ↔ 수정.
 * 수정은 7개 항목을 모두 보낸다. 비운 칸은 null로 보내 지운다[확인: PUT에서 null = 삭제인지 백엔드 확인].
 */
export function ProfileSection({ profile }: { profile: Profile }) {
  const queryClient = useQueryClient();
  const [isEditing, setIsEditing] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);

  const save = useMutation({
    mutationFn: (fields: BasicProfileFields) => saveProfile(fields, profile.version),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['profile'] });
      setIsEditing(false);
    },
    onError: (error) => {
      if (toProblem(error)?.code === 'PROFILE_VERSION_CONFLICT') {
        setErrorText(VERSION_CONFLICT_MESSAGE);
        void queryClient.invalidateQueries({ queryKey: ['profile'] });
      } else {
        setErrorText(errorMessage(error));
      }
    },
  });

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const { fields, isInvalid } = readBasicFields(new FormData(e.currentTarget));
    if (isInvalid) return setErrorText(INVALID_INPUT_MESSAGE);
    setErrorText(null);
    save.mutate(fields);
  };

  return (
    <Box tone="sand">
      <h2 className="m-0 mb-1.5 text-lg font-bold">주거 프로필</h2>
      <p className="mt-0 mb-3 text-sm text-mute">새 대화를 시작할 때 조건으로 미리 채워져요.</p>

      {isEditing ? (
        // version이 바뀌면(충돌 후 다시 불러옴) 입력칸을 최신 값으로 다시 그린다.
        <form key={profile.version} className="grid gap-3" onSubmit={handleSubmit} noValidate>
          <BasicProfileInputs defaults={profile} />
          {errorText && (
            <p role="alert" className="m-0 text-sm font-semibold text-bad">
              {errorText}
            </p>
          )}
          <div className="flex gap-2">
            <Button type="submit" variant="primary" disabled={save.isPending}>
              {save.isPending ? '저장하고 있어요' : '저장'}
            </Button>
            <Button
              onClick={() => {
                setIsEditing(false);
                setErrorText(null);
              }}
              disabled={save.isPending}
            >
              취소
            </Button>
          </div>
        </form>
      ) : (
        <>
          <dl className="m-0 mb-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
            {rows(profile).map(([label, value]) => (
              <div key={label} className="contents">
                <dt className="text-mute">{label}</dt>
                <dd className="m-0">{value ?? <span className="text-mute">미입력</span>}</dd>
              </div>
            ))}
          </dl>
          <Button variant="link" onClick={() => setIsEditing(true)}>
            수정하기
          </Button>
        </>
      )}
    </Box>
  );
}
