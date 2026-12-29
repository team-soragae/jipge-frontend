import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { deleteConversation, fetchConversations } from './chatApi';

export const CONVERSATIONS_KEY = ['conversations'] as const;

/** 회원 대화 목록(최신순). nextCursor로 다음 쪽을 이어 읽는다(화면설계서 4.4.1). */
export function useConversations(isMember: boolean) {
  const query = useInfiniteQuery({
    queryKey: CONVERSATIONS_KEY,
    queryFn: ({ pageParam }) => fetchConversations(pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    enabled: isMember,
  });
  return {
    ...query,
    // 제목은 첫 질문에서 정해진다. 제목이 없으면 질문 없이 만든 빈 대화라 목록에서 뺀다
    // (회원이 새 대화 화면을 열면 조건 미리 채우기를 위해 대화를 먼저 만든다).
    conversations:
      query.data?.pages.flatMap((page) => page.items.filter((c) => c.title !== null)) ?? [],
  };
}

/** 대화 삭제. 끝나면 목록과 핀 목록을 다시 읽는다(서버가 그 대화의 핀도 지운다). */
export function useDeleteConversation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteConversation,
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: CONVERSATIONS_KEY });
      void queryClient.invalidateQueries({ queryKey: ['pins'] });
    },
  });
}
