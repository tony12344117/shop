import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { productApiHandler } from './server/productApi';

// /api/product 를 dev·preview 서버에 장착 — 실시간 상품 조회 API
function productApi(): Plugin {
  type Handler = (...args: Parameters<typeof productApiHandler>) => void;
  const attach = (middlewares: { use: (path: string, handler: Handler) => void }) => {
    middlewares.use('/api/product', (req, res) => void productApiHandler(req, res));
  };
  return {
    name: 'pricemate-product-api',
    configureServer(server) { attach(server.middlewares); },
    configurePreviewServer(server) { attach(server.middlewares); }
  };
}

export default defineConfig({
  plugins: [react(), productApi()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) }
  },
  build: {
    rollupOptions: {
      output: {
        // 벤더 청크 분리 — 앱 코드 수정 시 react 번들 캐시가 유지된다
        codeSplitting: {
          groups: [{ name: 'react', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ }]
        }
      }
    }
  }
});
