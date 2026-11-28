import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { pwa } from './scripts/vite-pwa.ts';

// base './' : GitHub Pages 하위 경로·아티팩트 어디서든 상대 경로로 동작
// SVG 그림은 data URI로 넣고(외부 이미지 차단 환경 대비), 글꼴은 파일로 둔다.
export default defineConfig({
  base: './',
  plugins: [react(), pwa()],
  define: { __BUILD_TIME__: JSON.stringify(new Date().toISOString()) },
  build: {
    assetsInlineLimit: (file: string) => (file.endsWith('.svg') ? true : undefined),
    chunkSizeWarningLimit: 1500,   // 낱말 그림 205장이 data URI로 들어가 1MB 가까이 됨(gzip 약 180KB)
  },
});
