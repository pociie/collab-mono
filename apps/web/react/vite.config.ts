import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import rsc from '@vitejs/plugin-rsc';
import path from 'path';

const componentsRoot = path.resolve(__dirname, '../../components');
const supportingDomainRoot = path.resolve(componentsRoot, 'supporting-domain');
const genericSubDomainRoot = path.resolve(componentsRoot, 'generic-sub-domain');
const teamHttpOrigin = process.env['COLLAB_TEAM_HTTP_ORIGIN'] ?? 'http://localhost:3003';
const workspaceHttpOrigin = process.env['COLLAB_WORKSPACE_HTTP_ORIGIN'] ?? 'http://localhost:3002';
const workspaceRscOrigin = process.env['COLLAB_WORKSPACE_RSC_ORIGIN'] ?? 'http://localhost:13002';
const chatHttpOrigin = process.env['COLLAB_CHAT_HTTP_ORIGIN'] ?? 'http://localhost:3001';
const chatRscOrigin = process.env['COLLAB_CHAT_RSC_ORIGIN'] ?? 'http://localhost:13001';
const reportHttpOrigin = process.env['COLLAB_REPORT_HTTP_ORIGIN'] ?? 'http://localhost:3004';
const reportRscOrigin = process.env['COLLAB_REPORT_RSC_ORIGIN'] ?? 'http://localhost:13004';
const teamRscOrigin = process.env['COLLAB_TEAM_RSC_ORIGIN'] ?? 'http://localhost:13003';

export default defineConfig({
  appType: 'spa',
  plugins: [rsc({ serverHandler: false }), react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@shared': path.resolve(__dirname, '../shared'),
      '@collab/app-display-system/react': path.resolve(
        supportingDomainRoot,
        'display-system/composition/react-display-system.tsx',
      ),
      '@collab/app-display-system/composition': path.resolve(
        supportingDomainRoot,
        'display-system/composition/index.ts',
      ),
      '@collab/app-display-system/read-model': path.resolve(
        supportingDomainRoot,
        'display-system/read-model.ts',
      ),
      '@collab/app-display-system/inbound': path.resolve(
        supportingDomainRoot,
        'display-system/inbound.ts',
      ),
      '@collab/app-display-system/styles': path.resolve(
        supportingDomainRoot,
        'display-system/styles',
      ),
      '@collab/app-display-system': path.resolve(supportingDomainRoot, 'display-system/index.ts'),
      '@collab/app-tool-runtime/composition': path.resolve(
        supportingDomainRoot,
        'tool-runtime/composition/index.ts',
      ),
      '@collab/app-tool-runtime/read-model': path.resolve(
        supportingDomainRoot,
        'tool-runtime/read-model.ts',
      ),
      '@collab/app-tool-runtime/inbound': path.resolve(
        supportingDomainRoot,
        'tool-runtime/inbound.ts',
      ),
      '@collab/app-tool-runtime/generated': path.resolve(
        supportingDomainRoot,
        'tool-runtime/generated/index.ts',
      ),
      '@collab/app-tool-runtime': path.resolve(supportingDomainRoot, 'tool-runtime/index.ts'),
      '@collab/app-admin': path.resolve(genericSubDomainRoot, 'admin/index.ts'),
    },
  },
  server: {
    proxy: {
      // Specific paths first — avoids prefix collisions (/team-admin vs /team)
      '/workspace/project-snapshot': { target: workspaceRscOrigin, changeOrigin: true },
      '/workspace/documents': { target: workspaceHttpOrigin, changeOrigin: true },
      '/workspace/revision': { target: workspaceHttpOrigin, changeOrigin: true },
      '/workspace.rsc': { target: workspaceRscOrigin, changeOrigin: true },
      '/chat.rsc': { target: chatRscOrigin, changeOrigin: true },
      '/report.rsc': { target: reportRscOrigin, changeOrigin: true },
      '/team.rsc': { target: teamRscOrigin, changeOrigin: true },
      '/socket.io': { target: chatHttpOrigin, changeOrigin: true, ws: true },
      // Rewrite rules before their shorter-prefix siblings
      '/team-admin': {
        target: teamHttpOrigin,
        changeOrigin: true,
        rewrite: requestPath => requestPath.replace(/^\/team-admin/, '/admin'),
      },
      '/workspace-admin': {
        target: workspaceHttpOrigin,
        changeOrigin: true,
        rewrite: requestPath => requestPath.replace(/^\/workspace-admin/, '/admin'),
      },
      '/auth': {
        target: teamHttpOrigin,
        changeOrigin: true,
      },
      '/bootstrap': {
        target: teamHttpOrigin,
        changeOrigin: true,
      },
      '/report-api': {
        target: reportHttpOrigin,
        changeOrigin: true,
        rewrite: requestPath => requestPath.replace(/^\/report-api/, ''),
      },
      // Generic prefix routes last
      '/local-tools': { target: teamHttpOrigin, changeOrigin: true },
      '/team': { target: teamHttpOrigin, changeOrigin: true },
      '/admin': { target: teamHttpOrigin, changeOrigin: true },
    },
  },
});
