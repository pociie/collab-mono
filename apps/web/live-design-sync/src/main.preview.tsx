// =============================================================
// live-design-sync preview entry — claude.ai/design 캔버스용 라이브 앱 빌드.
//
// 실제 react 앱(apps/web/react/src)을 그대로 마운트하되, 마운트 전에 백엔드
// shim 을 설치해 모든 상대경로 호출이 라이브 백엔드(localhost:<port>)로 가게 합니다.
// react 앱 파일은 수정하지 않고 import 만 합니다(zero-touch).
//
// '@'      → ../react/src,   '@shared' → ../../shared   (vite.config.ts alias)
// =============================================================
import { installBackendShim } from './install-backend-shim';
import { installCommentOverlay } from './comment-overlay/install-comment-overlay';

// ⚠️ 앱/스토어 import 보다 먼저 shim 설치 (모듈 평가 중 발생할 수 있는
//    fetch 까지 잡기 위해 최상단에서 즉시 실행).
installBackendShim();

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClientProvider } from '@tanstack/react-query';
import { App } from '@/App';
import { makeQueryClient } from '@/lib/react-query/query-client';

// 앱과 동일한 전역 스타일 (apps/web/react/src/main.tsx 와 일치)
import '@shared/styles/design-system.css';
import '@shared/styles/themes.css';
import '@shared/styles/settings-panel.css';
import '@shared/styles/settings-modal.css';
import '@shared/styles/component-vars.css';
import '@shared/styles/kit.css';
import '@shared/styles/app.css';
import '@shared/styles/plugin-doc-viewer.css';
import '@shared/styles/plugin-report-viewer.css';

const queryClient = makeQueryClient();

const rootEl = document.getElementById('root');
if (!rootEl) throw new Error('#root element not found');

createRoot(rootEl).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </StrictMode>,
);

// 디자인 코멘트 오버레이 (VITE_ENABLE_COMMENTS='false' 로 끌 수 있음, 기본 on)
if (import.meta.env.VITE_ENABLE_COMMENTS !== 'false') {
  installCommentOverlay();
}
