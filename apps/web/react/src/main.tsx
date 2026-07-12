import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClientProvider } from '@tanstack/react-query';
import { DisplaySystemProvider } from '@collab/app-display-system/react';
import { App } from '@/App';
import { makeQueryClient } from '@/lib/react-query/query-client';

const queryClient = makeQueryClient();

import '@collab/app-display-system/styles/design-system.css';
import '@collab/app-display-system/styles/themes.css';
import '@shared/styles/settings-panel.css';
import '@shared/styles/settings-modal.css';
import '@collab/app-display-system/styles/component-vars.css';
import '@shared/styles/kit.css';
import '@shared/styles/app.css';
import '@shared/styles/plugin-doc-viewer.css';
import '@shared/styles/plugin-report-viewer.css';

const rootEl = document.getElementById('root');
if (!rootEl) throw new Error('#root element not found');

createRoot(rootEl).render(
  <StrictMode>
    <DisplaySystemProvider>
      <QueryClientProvider client={queryClient}>
        <App />
      </QueryClientProvider>
    </DisplaySystemProvider>
  </StrictMode>,
);
