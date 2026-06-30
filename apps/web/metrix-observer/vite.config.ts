import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const workspaceRoot = path.resolve(fileURLToPath(new URL('../../..', import.meta.url)));
const sourcePreviewLimit = 240_000;

const sourcePreviewPlugin = () => ({
  name: 'metrix-observer-source-preview',
  configureServer(server: { middlewares: { use: (route: string, handler: (request: import('node:http').IncomingMessage, response: import('node:http').ServerResponse) => void) => void } }) {
    server.middlewares.use('/__metrix/source', (request, response) => {
      void (async () => {
        try {
          const requestUrl = new URL(request.url ?? '', 'http://metrix-observer.local');
          const requestedPath = requestUrl.searchParams.get('path')?.trim();
          if (!requestedPath) {
            response.writeHead(400, { 'content-type': 'application/json' });
            response.end(JSON.stringify({ error: 'Missing path.' }));
            return;
          }

          const absolutePath = path.resolve(workspaceRoot, requestedPath);
          const relativePath = path.relative(workspaceRoot, absolutePath);
          if (relativePath.startsWith('..') || path.isAbsolute(relativePath)) {
            response.writeHead(403, { 'content-type': 'application/json' });
            response.end(JSON.stringify({ error: 'Path is outside workspace.' }));
            return;
          }

          const stats = await fs.stat(absolutePath);
          response.setHeader('content-type', 'application/json');
          if (stats.isDirectory()) {
            const entries = await fs.readdir(absolutePath, { withFileTypes: true });
            response.end(JSON.stringify({
              path: relativePath,
              kind: 'directory',
              entries: entries
                .filter(entry => !entry.name.startsWith('.'))
                .slice(0, 80)
                .map(entry => ({
                  name: entry.name,
                  type: entry.isDirectory() ? 'directory' : 'file',
                  path: path.join(relativePath, entry.name),
                })),
            }));
            return;
          }

          if (!stats.isFile()) {
            response.writeHead(415, { 'content-type': 'application/json' });
            response.end(JSON.stringify({ error: 'Path is not a file or directory.' }));
            return;
          }

          if (stats.size > sourcePreviewLimit) {
            response.end(JSON.stringify({
              path: relativePath,
              kind: 'file',
              size: stats.size,
              truncated: true,
              content: await fs.readFile(absolutePath, 'utf8').then(content => content.slice(0, sourcePreviewLimit)),
            }));
            return;
          }

          response.end(JSON.stringify({
            path: relativePath,
            kind: 'file',
            size: stats.size,
            truncated: false,
            content: await fs.readFile(absolutePath, 'utf8'),
          }));
        } catch (error) {
          response.writeHead(404, { 'content-type': 'application/json' });
          response.end(JSON.stringify({ error: error instanceof Error ? error.message : 'Source preview failed.' }));
        }
      })();
    });
  },
});

export default defineConfig({
  appType: 'spa',
  plugins: [react(), sourcePreviewPlugin()],
  server: {
    proxy: {
      '/socket.io': { target: 'http://localhost:3001', changeOrigin: true, ws: true },
      '/team': { target: 'http://localhost:3003', changeOrigin: true },
      '/local-tools': { target: 'http://localhost:3003', changeOrigin: true },
    },
  },
});
