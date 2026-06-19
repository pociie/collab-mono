import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClientProvider } from '@tanstack/react-query';
import { App } from '@/App';
import { makeQueryClient } from '@/lib/react-query/query-client';

const queryClient = makeQueryClient();

import '@shared/styles/design-system.css';
import '@shared/styles/themes.css';
import '@shared/styles/settings-panel.css';
import '@shared/styles/settings-modal.css';
import '@shared/styles/component-vars.css';
import '@shared/styles/kit.css';
import '@shared/styles/app.css';
import '@shared/styles/plugin-doc-viewer.css';
import '@shared/styles/plugin-report-viewer.css';

const rootEl = document.getElementById('root');
if (!rootEl) throw new Error('#root element not found');

createRoot(rootEl).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </StrictMode>,
);
