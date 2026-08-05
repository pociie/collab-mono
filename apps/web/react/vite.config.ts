import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import rsc from '@vitejs/plugin-rsc';
import path from 'path';

const componentsRoot = path.resolve(__dirname, '../../components');
const supportingDomainRoot = path.resolve(componentsRoot, 'supporting-domain');
const genericSubDomainRoot = path.resolve(componentsRoot, 'generic-sub-domain');
const teamApiProxy = process.env.COLLAB_TEAM_API?.trim() || 'http://localhost:3003';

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
      '/workspace/project-snapshot': { target: 'http://localhost:13002', changeOrigin: true },
      '/workspace/documents': { target: 'http://localhost:3002', changeOrigin: true },
      '/workspace/revision': { target: 'http://localhost:3002', changeOrigin: true },
      '/workspace.rsc': { target: 'http://localhost:13002', changeOrigin: true },
      '/chat.rsc': { target: 'http://localhost:13001', changeOrigin: true },
      '/report.rsc': { target: 'http://localhost:13004', changeOrigin: true },
      '/team.rsc': { target: 'http://localhost:13003', changeOrigin: true },
      '/socket.io': { target: 'http://localhost:3001', changeOrigin: true, ws: true },
      // Rewrite rules before their shorter-prefix siblings
      '/team-admin': {
        target: teamApiProxy,
        changeOrigin: true,
        rewrite: requestPath => requestPath.replace(/^\/team-admin/, '/admin'),
      },
      '/workspace-admin': {
        target: 'http://localhost:3002',
        changeOrigin: true,
        rewrite: requestPath => requestPath.replace(/^\/workspace-admin/, '/admin'),
      },
      '/auth': {
        target: teamApiProxy,
        changeOrigin: true,
      },
      '/report-api': {
        target: 'http://localhost:3004',
        changeOrigin: true,
        rewrite: requestPath => requestPath.replace(/^\/report-api/, ''),
      },
      // Generic prefix routes last
      '/local-tools': { target: teamApiProxy, changeOrigin: true },
      '/team': { target: teamApiProxy, changeOrigin: true },
      '/admin': { target: teamApiProxy, changeOrigin: true },
    },
  },
});
