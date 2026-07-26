import React from 'react';
import { createRoot } from 'react-dom/client';
import { startToolRuntimeHandshake } from '@collab/app-tool-runtime/composition';
import {
  getBrowserDisplayRuntime,
  startDisplayPreferencesClient,
} from '@collab/app-display-system/composition';
import { DesignEditorApp } from './DesignEditorApp';
import '@collab/app-display-system/styles/design-system.css';
import '@collab/app-display-system/styles/themes.css';
import '@collab/app-display-system/styles/component-vars.css';
import './styles.css';

const displayRuntime = getBrowserDisplayRuntime();
startToolRuntimeHandshake({ toolId: 'design-editor' });
startDisplayPreferencesClient({ runtime: displayRuntime, requestInitialPreferences: true });

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <DesignEditorApp />
  </React.StrictMode>,
);
