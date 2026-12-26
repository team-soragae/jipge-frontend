import { QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from 'react-router';
import { setSessionLostHandler } from '@/api/client';
import { queryClient } from '@/api/queryClient';
import { createSessionLostHandler } from '@/features/auth/sessionLost';
import { router } from './router';

// 재발급도 실패하면 로그인 상태를 지우고 S06으로 보낸다(api/client.ts 세션 만료 처리).
setSessionLostHandler(createSessionLostHandler((to) => router.navigate(to)));

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  );
}
