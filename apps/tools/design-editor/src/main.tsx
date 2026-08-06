import React from 'react';
import { createRoot } from 'react-dom/client';
import { startToolRuntimeHandshake } from '@collab/app-tool-runtime/composition';
import {
  getBrowserDisplayRuntime,
  startDisplayPreferencesClient,
} from '@collab/app-display-system/composition';
import { DesignEditorApp } from './DesignEditorApp';
import { currentDesignEditorToolSessionBinding } from './mcp/toolSessionBinding';
import { currentDesignEditorLauncherOrigin } from './settings-sync/designEditorSettingsSync';
import '@collab/app-display-system/styles/design-system.css';
import '@collab/app-display-system/styles/themes.css';
import '@collab/app-display-system/styles/component-vars.css';
import './styles.css';
import './visual-system/designEditorConversationGallery.css';

const displayRuntime = getBrowserDisplayRuntime();
const launcherOrigin = currentDesignEditorLauncherOrigin();
if (launcherOrigin) {
  startToolRuntimeHandshake({
    toolId: 'design-editor',
    targetOrigin: launcherOrigin,
  });
}
// Capture the non-secret binding into this tab's sessionStorage and scrub it
// from the shareable address bar before any authenticated bridge request.
currentDesignEditorToolSessionBinding();
startDisplayPreferencesClient({ runtime: displayRuntime, requestInitialPreferences: true });

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <DesignEditorApp />
  </React.StrictMode>,
);
