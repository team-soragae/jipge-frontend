import { useQuery } from '@tanstack/react-query';
import { fetchMe } from '@/features/auth/authApi';
import { toProblem } from '@/api/client';
import type { Me } from './types';

/**
 * 로그인 상태. 401이면 비회원으로 본다.
 * 화면 제한은 안내용이고, 실제 권한 검사는 서버가 한다(NFR-002·003).
 */
export function useMe() {
  const query = useQuery<Me | null>({
    queryKey: ['me'],
    queryFn: async () => {
      try {
        return await fetchMe();
      } catch (error) {
        if (toProblem(error)?.status === 401) return null;
        throw error;
      }
    },
  });
  const me = query.data ?? null;
  return {
    me,
    isLoading: query.isLoading,
    isMember: me?.status === 'ACTIVE',
    isPending: me?.status === 'PENDING',
  };
}
