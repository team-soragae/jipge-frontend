import { QueryClient } from '@tanstack/react-query';
import { toProblem } from './client';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false,
      // 4xx는 다시 시도해도 같은 결과라 재시도하지 않는다.
      retry: (failureCount, error) => {
        const status = toProblem(error)?.status ?? 0;
        if (status >= 400 && status < 500) return false;
        return failureCount < 1;
      },
    },
  },
});
