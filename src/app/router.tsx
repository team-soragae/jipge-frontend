import { createBrowserRouter } from 'react-router';
import { AppLayout } from '@/components/layout/AppLayout';
import { ROUTES } from '@/constants/screens';
import { ChatPage } from '@/pages/ChatPage';
import { ConsentPage } from '@/pages/ConsentPage';
import { LoginPage } from '@/pages/LoginPage';
import { MainPage } from '@/pages/MainPage';
import { MyPage } from '@/pages/MyPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { OnboardingPage } from '@/pages/OnboardingPage';
import { PolicyPage } from '@/pages/PolicyPage';
import { RegionPage } from '@/pages/RegionPage';
import { RiskPage } from '@/pages/RiskPage';
import { TermsPage } from '@/pages/TermsPage';

export const router = createBrowserRouter([
  {
    element: <AppLayout />,
    children: [
      { path: ROUTES.main, element: <MainPage /> },
      { path: ROUTES.onboarding, element: <OnboardingPage /> },
      // /chat과 /chat/{id}를 한 route로 둔다. 첫 질문 뒤 주소를 바꿔도 ChatPage가 다시 마운트되지 않아
      // 답변을 받던 SSE 상태가 유지된다.
      { path: `${ROUTES.chat}/:conversationId?`, element: <ChatPage /> },
      { path: ROUTES.consent, element: <ConsentPage /> },
      { path: ROUTES.login, element: <LoginPage /> },
      { path: ROUTES.risk, element: <RiskPage /> },
      { path: ROUTES.policy, element: <PolicyPage /> },
      { path: ROUTES.region, element: <RegionPage /> },
      { path: ROUTES.my, element: <MyPage /> },
      { path: `${ROUTES.terms}/:type`, element: <TermsPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
