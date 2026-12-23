import { http } from '@/api/client';
import type { Profile, ProfileFields } from './types';

/** 내 주거 프로필(회원). */
export async function fetchProfile(): Promise<Profile> {
  const { data } = await http.get<Profile>('/api/v1/me/profile');
  return data;
}

/**
 * 프로필 저장(version +1). expectedVersion이 다르면 409 PROFILE_VERSION_CONFLICT,
 * 민감정보 동의 없이 소득·자산을 보내면 403 SENSITIVE_CONSENT_REQUIRED.
 */
export async function saveProfile(
  fields: ProfileFields,
  expectedVersion: number,
): Promise<{ version: number }> {
  const { data } = await http.put<{ version: number }>('/api/v1/me/profile', {
    ...fields,
    expectedVersion,
  });
  return data;
}

/** 소득·자산만 삭제한다(REQ-008). */
export async function deleteFinancial(): Promise<void> {
  await http.delete('/api/v1/me/profile/financial');
}
