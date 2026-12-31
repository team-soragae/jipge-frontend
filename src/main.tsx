import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from '@/app/App';
import { applyTheme, readTheme } from '@/features/theme/theme';
import '@/styles/index.css';

// 첫 화면을 그리기 전에 화면 모드를 맞춰 깜빡이지 않게 한다.
applyTheme(readTheme());

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
