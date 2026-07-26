import React from 'react';
import { createRoot } from 'react-dom/client';
import { startToolRuntimeHandshake } from '@collab/app-tool-runtime/composition';
import {
  getBrowserDisplayRuntime,
  startDisplayPreferencesClient,
} from '@collab/app-display-system/composition';
import { AgentRuntimeObserverApp } from './AgentRuntimeObserverApp';
import '@collab/app-display-system/styles/design-system.css';
import '@collab/app-display-system/styles/themes.css';
import '@collab/app-display-system/styles/component-vars.css';
import './styles.css';

const displayRuntime = getBrowserDisplayRuntime();
startToolRuntimeHandshake({ toolId: 'agent-runtime-observer' });
startDisplayPreferencesClient({ runtime: displayRuntime, requestInitialPreferences: true });

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AgentRuntimeObserverApp />
  </React.StrictMode>,
);
