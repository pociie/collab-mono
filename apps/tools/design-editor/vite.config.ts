import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import { createLiveSyncCommentBridgeMiddleware } from './server/liveSyncCommentBridge';
import { createDesignEditorBridgeMiddleware } from './server/mcpBridgeServer';

const repoRoot = path.resolve(import.meta.dirname, '../../..');
const componentsRoot = path.resolve(repoRoot, 'apps/components/supporting-domain');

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
        server.middlewares.use(
          '/api/design-editor',
          createDesignEditorBridgeMiddleware({ repoRoot }),
        );
        server.middlewares.use(
          '/api/live-sync-comments',
          createLiveSyncCommentBridgeMiddleware({ repoRoot }),
        );
      },
      configurePreviewServer(server) {
        server.middlewares.use(
          '/api/design-editor',
          createDesignEditorBridgeMiddleware({ repoRoot }),
        );
        server.middlewares.use(
          '/api/live-sync-comments',
          createLiveSyncCommentBridgeMiddleware({ repoRoot }),
        );
      },
    },
  ],
});
