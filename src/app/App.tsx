import { QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from 'react-router';
import { issueCsrfToken, setSessionLostHandler } from '@/api/client';
import { queryClient } from '@/api/queryClient';
import { createSessionLostHandler } from '@/features/auth/sessionLost';
import { router } from './router';

// 재발급도 실패하면 로그인 상태를 지우고 S06으로 보낸다(api/client.ts 세션 만료 처리).
setSessionLostHandler(createSessionLostHandler((to) => router.navigate(to)));
// 화면을 처음 열 때 CSRF 토큰 쿠키를 받아 둔다. 구글 로그인 뒤에는 쿠키가 지워져 있어서,
// 이걸 안 하면 로그인 직후 첫 POST(약관 동의 등)가 403 CSRF_INVALID로 실패한다.
void issueCsrfToken();

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  );
}
