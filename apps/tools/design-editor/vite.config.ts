import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import { createLiveSyncCommentBridgeMiddleware } from './server/liveSyncCommentBridge';
import { createDesignEditorBridgeMiddleware } from './server/mcpBridgeServer';
import { createDesignConversationBridgeMiddleware } from './server/designConversationBridge';
import { createDesignPromptBridgeMiddleware } from './server/designPromptBridge';
import { createDesignImagePromptBridgeMiddleware } from './server/designImagePromptBridge';
import { createDesignAssetBridgeMiddleware } from './server/designAssetBridge';
import { DesignEditorToolSessionRegistry } from './server/designEditorToolSessionRegistry';
import { createToolSessionProvisionMiddleware } from './server/toolSessionProvisionBridge';
import { createToolSessionRevocationMiddleware } from './server/toolSessionRevocationBridge';
import { createToolSessionLogoutMiddleware } from './server/toolSessionLogoutBridge';
import { createDesignEditorBrowsingContextHeadersMiddleware } from './server/designEditorBrowsingContextHeaders';

const repoRoot = path.resolve(import.meta.dirname, '../../..');
const componentsRoot = path.resolve(repoRoot, 'apps/components/supporting-domain');
const toolOrigin = process.env.COLLAB_DESIGN_EDITOR_URL?.trim() || 'http://127.0.0.1:5180';
const teamApi = process.env.COLLAB_TEAM_API?.trim() || 'http://127.0.0.1:3003';
const allowedWebOrigins = [
  ...new Set([
    process.env.COLLAB_WEB_URL?.trim() || 'http://127.0.0.1:5173',
    process.env.COLLAB_WEB_URL?.trim() || 'http://localhost:5173',
  ]),
];
const launchBrokerProfile =
  process.env.COLLAB_DESIGN_EDITOR_LAUNCH_BROKER_PROFILE?.trim() ||
  (process.env.NODE_ENV === 'production' ? 'production' : 'development');

function installDesignEditorMiddleware(server: {
  middlewares: import('vite').Connect.Server;
  httpServer?: { once(event: 'close', listener: () => void): unknown } | null;
}) {
  const sessions = new DesignEditorToolSessionRegistry(repoRoot);
  server.middlewares.use(createDesignEditorBrowsingContextHeadersMiddleware());
  const designEditorBridge = createDesignEditorBridgeMiddleware({
    repoRoot,
    sessionRegistry: sessions,
  });
  server.middlewares.use(
    '/api/tool-session/provision',
    createToolSessionProvisionMiddleware({
      teamApi,
      toolOrigin,
      allowedWebOrigins,
      registry: sessions,
      redemptionSecret: process.env.COLLAB_DESIGN_EDITOR_LAUNCH_REDEMPTION_SECRET?.trim(),
    }),
  );
  server.middlewares.use(
    '/api/tool-session/revoke-credential',
    createToolSessionRevocationMiddleware({
      registry: sessions,
      toolOrigin,
      brokerProfile: launchBrokerProfile,
      redemptionSecret: process.env.COLLAB_DESIGN_EDITOR_LAUNCH_REDEMPTION_SECRET?.trim(),
    }),
  );
  server.middlewares.use(
    '/api/tool-session/logout',
    createToolSessionLogoutMiddleware({ registry: sessions, toolOrigin }),
  );
  server.middlewares.use('/api/design-editor', designEditorBridge);
  server.httpServer?.once('close', () => {
    void Promise.all([designEditorBridge.dispose(), sessions.dispose()]);
  });
  return sessions;
}

export default defineConfig({
  appType: 'spa',
  resolve: {
    alias: {
      '@collab/app-display-system/react': path.resolve(
        componentsRoot,
        'display-system/composition/react-display-system.tsx',
      ),
      '@collab/app-display-system/composition': path.resolve(
        componentsRoot,
        'display-system/composition/index.ts',
      ),
      '@collab/app-display-system/read-model': path.resolve(
        componentsRoot,
        'display-system/read-model.ts',
      ),
      '@collab/app-display-system/inbound': path.resolve(
        componentsRoot,
        'display-system/inbound.ts',
      ),
      '@collab/app-display-system/styles': path.resolve(componentsRoot, 'display-system/styles'),
      '@collab/app-display-system': path.resolve(componentsRoot, 'display-system/index.ts'),
      '@collab/app-tool-runtime/composition': path.resolve(
        componentsRoot,
        'tool-runtime/composition/index.ts',
      ),
      '@collab/app-tool-runtime': path.resolve(componentsRoot, 'tool-runtime/index.ts'),
    },
  },
  plugins: [
    react(),
    {
      name: 'collab-design-editor-mcp-bridge',
      configureServer(server) {
        const sessions = installDesignEditorMiddleware(server);
        server.middlewares.use(
          '/api/design-conversation',
          createDesignConversationBridgeMiddleware({ repoRoot, sessionRegistry: sessions }),
        );
        server.middlewares.use(
          '/api/design-prompt',
          createDesignPromptBridgeMiddleware({ repoRoot, sessionRegistry: sessions }),
        );
        server.middlewares.use(
          '/api/design-image-prompt',
          createDesignImagePromptBridgeMiddleware({ sessionRegistry: sessions }),
        );
        server.middlewares.use(
          '/api/design-assets',
          createDesignAssetBridgeMiddleware({ repoRoot, sessionRegistry: sessions }),
        );
        server.middlewares.use(
          '/api/live-sync-comments',
          createLiveSyncCommentBridgeMiddleware({ repoRoot }),
        );
      },
      configurePreviewServer(server) {
        const sessions = installDesignEditorMiddleware(server);
        server.middlewares.use(
          '/api/design-conversation',
          createDesignConversationBridgeMiddleware({ repoRoot, sessionRegistry: sessions }),
        );
        server.middlewares.use(
          '/api/design-prompt',
          createDesignPromptBridgeMiddleware({ repoRoot, sessionRegistry: sessions }),
        );
        server.middlewares.use(
          '/api/design-image-prompt',
          createDesignImagePromptBridgeMiddleware({ sessionRegistry: sessions }),
        );
        server.middlewares.use(
          '/api/design-assets',
          createDesignAssetBridgeMiddleware({ repoRoot, sessionRegistry: sessions }),
        );
        server.middlewares.use(
          '/api/live-sync-comments',
          createLiveSyncCommentBridgeMiddleware({ repoRoot }),
        );
      },
    },
  ],
});
