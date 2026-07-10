import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { fileURLToPath } from 'node:url';

// 데모/아티팩트 배포용 단일 HTML 빌드 — JS·CSS를 전부 인라인한다.
// (외부 요청이 차단된 샌드박스 뷰어에서도 동작해야 하므로 CDN 폰트는 빌드 후 제거)
export default defineConfig({
  plugins: [react(), viteSingleFile()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) }
  },
  build: { outDir: 'dist-demo' }
});
