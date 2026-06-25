import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import rsc from '@vitejs/plugin-rsc';
import path from 'path';

export default defineConfig({
  appType: 'spa',
  plugins: [
    rsc({ serverHandler: false }),
    react(),
  ],
  resolve: {
    alias: {
      '@':           path.resolve(__dirname, './src'),
      '@shared':     path.resolve(__dirname, '../shared'),
    },
  },
  server: {
    proxy: {
      // Specific paths first — avoids prefix collisions (/team-admin vs /team)
      '/workspace/project-snapshot': { target: 'http://localhost:13002', changeOrigin: true },
      '/workspace/documents':        { target: 'http://localhost:3002',  changeOrigin: true },
      '/workspace/revision':         { target: 'http://localhost:3002',  changeOrigin: true },
      '/workspace.rsc': { target: 'http://localhost:13002', changeOrigin: true },
      '/report.rsc':    { target: 'http://localhost:13004', changeOrigin: true },
      '/team.rsc':      { target: 'http://localhost:13003', changeOrigin: true },
      '/socket.io':     { target: 'http://localhost:3001',  changeOrigin: true, ws: true },
      // Rewrite rules before their shorter-prefix siblings
      '/team-admin': {
        target: 'http://localhost:3003',
        changeOrigin: true,
        rewrite: requestPath => requestPath.replace(/^\/team-admin/, '/admin'),
      },
      '/workspace-admin': {
        target: 'http://localhost:3002',
        changeOrigin: true,
        rewrite: requestPath => requestPath.replace(/^\/workspace-admin/, '/admin'),
      },
      '/report-api': {
        target: 'http://localhost:3004',
        changeOrigin: true,
        rewrite: requestPath => requestPath.replace(/^\/report-api/, ''),
      },
      // Generic prefix routes last
      '/local-tools': { target: 'http://localhost:3003', changeOrigin: true },
      '/team':        { target: 'http://localhost:3003', changeOrigin: true },
      '/admin':       { target: 'http://localhost:3003', changeOrigin: true },
    },
  },
});
