import { fileURLToPath, URL } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { devApiMock } from './mock/devApiMock.ts';

// 로컬에서도 /api·/ai를 같은 주소로 불러 쿠키가 그대로 붙게 한다(개발환경 v2.0, D-08).
// `npm run dev:mock`(--mode mock)이면 서버에 아직 없는 API를 프론트 목업이 대신 응답한다(M1).
export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), mode === 'mock' && devApiMock()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: {
    port: 3000,
    strictPort: true,
    proxy: {
      '/api': 'http://localhost:8080',
      '/ai': 'http://localhost:8000',
    },
  },
}));
