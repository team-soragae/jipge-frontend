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

export const router = createBrowserRouter([
  {
    element: <AppLayout />,
    children: [
      { path: ROUTES.main, element: <MainPage /> },
      { path: ROUTES.onboarding, element: <OnboardingPage /> },
      { path: ROUTES.chat, element: <ChatPage /> },
      { path: `${ROUTES.chat}/:conversationId`, element: <ChatPage /> },
      { path: ROUTES.consent, element: <ConsentPage /> },
      { path: ROUTES.login, element: <LoginPage /> },
      { path: ROUTES.risk, element: <RiskPage /> },
      { path: ROUTES.policy, element: <PolicyPage /> },
      { path: ROUTES.region, element: <RegionPage /> },
      { path: ROUTES.my, element: <MyPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
