import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import rsc from '@vitejs/plugin-rsc';
import path from 'path';

// =============================================================
// live-design-sync — claude.ai/design 캔버스용 라이브 앱 프리뷰 빌드.
//
// apps/web/react 의 실제 소스를 그대로 번들합니다(zero-touch import). 차이점:
//  · base: './'      → 디자인 프로젝트 서브폴더(app/)에서 정적 호스팅되므로 상대 경로
//  · entry           → index.html → src/main.preview.tsx (shim 설치 후 <App/> 마운트)
//  · dev proxy 없음   → 런타임 backend shim 이 상대경로를 절대 백엔드로 재작성
// =============================================================
export default defineConfig({
  appType: 'spa',
  base: './',
  plugins: [
    rsc({ serverHandler: false }),
    react(),
  ],
  resolve: {
    alias: {
      '@':       path.resolve(__dirname, '../react/src'),
      '@shared': path.resolve(__dirname, '../shared'),
    },
  },
  // CSS 모듈 클래스명에 소스 힌트(name__local)를 남겨, 코멘트 오버레이가 잡은
  // 클래스로 코드(어느 *.module.css/컴포넌트)를 역추적하기 쉽게 함.
  css: {
    modules: {
      generateScopedName: '[name]__[local]__[hash:base64:4]',
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    // 고정 파일명(콘텐츠 해시 제거) → 빌드마다 파일 세트가 불변.
    // design-sync push 시 "고아 정리"가 사라지고, 바뀐 청크만 갈아끼우면 됨.
    rollupOptions: {
      output: {
        entryFileNames: 'assets/[name].js',
        chunkFileNames: 'assets/[name].js',
        assetFileNames: 'assets/[name][extname]',
      },
    },
  },
});
