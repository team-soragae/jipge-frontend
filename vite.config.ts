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
    // changeOrigin: false로 Host(localhost:3000)를 그대로 넘긴다. 배포 Nginx처럼 같은 출처로 보여
    // Spring CORS가 브라우저 요청(Origin: localhost:3000)을 막지 않고, 리다이렉트도 3000으로 돌아온다.
    // (문자열로만 쓰면 Vite가 changeOrigin: true로 Host를 8080으로 바꿔 403 Invalid CORS request가 난다)
    proxy: {
      '/api': { target: 'http://localhost:8080', changeOrigin: false },
      '/ai': { target: 'http://localhost:8000', changeOrigin: false },
    },
  },
}));
