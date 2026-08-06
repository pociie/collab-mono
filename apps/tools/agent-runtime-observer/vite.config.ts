import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import rsc from '@vitejs/plugin-rsc';
import fs from 'node:fs/promises';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Connect } from 'vite';
import { handleRuntimeCorrelationRecipeManifestRequest } from './src/design-preview-host/runtimeCorrelationRecipeManifestEndpoint';

const WORKSPACE_REPORTS = {
  'refactor-coupling': 'apps/web/metrix-observer/public/metrics/refactor-coupling-report.json',
  'context-evidence': 'apps/web/metrix-observer/public/metrics/context-evidence-report.json',
} as const;

const componentsRoot = path.resolve(import.meta.dirname, '../../components/supporting-domain');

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
      '@collab/app-design-preview/react': path.resolve(
        componentsRoot,
        'design-preview/composition/react-preview-host.ts',
      ),
      '@collab/app-design-preview': path.resolve(componentsRoot, 'design-preview/index.ts'),
    },
  },
  plugins: [rsc({ serverHandler: false }), react(), workspaceReportServer()],
  server: {
    proxy: {
      '/chat.rsc': { target: chatGatewayRscProxyTarget(), changeOrigin: true },
      '/socket.io': { target: 'http://localhost:3001', changeOrigin: true, ws: true },
    },
  },
});

function chatGatewayRscProxyTarget() {
  const configured = process.env.VITE_CHAT_GATEWAY_RSC_URL?.trim();
  if (!configured) return 'http://localhost:13001';
  try {
    const url = new URL(configured);
    return `${url.protocol}//${url.host}`;
  } catch {
    return 'http://localhost:13001';
  }
}

function workspaceReportServer() {
  return {
    name: 'agent-runtime-observer-workspace-report-server',
    configureServer(server: { middlewares: Connect.Server }) {
      server.middlewares.use(handleRuntimeCorrelationRecipeManifestRequest);
      server.middlewares.use(handleWorkspaceReportRequest);
    },
    configurePreviewServer(server: { middlewares: Connect.Server }) {
      server.middlewares.use(handleRuntimeCorrelationRecipeManifestRequest);
      server.middlewares.use(handleWorkspaceReportRequest);
    },
  };
}

async function handleWorkspaceReportRequest(
  req: IncomingMessage,
  res: ServerResponse,
  next: Connect.NextFunction,
) {
  const requestUrl = new URL(req.url ?? '/', 'http://127.0.0.1');
  if (requestUrl.pathname !== '/observer-workspace-report') {
    next();
    return;
  }

  const workspacePath = requestUrl.searchParams.get('workspacePath') || process.cwd();
  const report = requestUrl.searchParams.get('report');
  if (!isWorkspaceReport(report)) {
    sendJson(res, 400, { error: 'Unsupported observer report kind.' });
    return;
  }

  const workspaceRoot = path.resolve(workspacePath);
  const reportPath = path.resolve(workspaceRoot, WORKSPACE_REPORTS[report]);
  if (!reportPath.startsWith(`${workspaceRoot}${path.sep}`)) {
    sendJson(res, 403, { error: 'Report path must stay inside the selected workspace.' });
    return;
  }

  try {
    const raw = await fs.readFile(reportPath, 'utf8');
    const value = JSON.parse(raw) as { generatedAt?: string };
    sendJson(res, 200, {
      path: reportPath,
      generatedAt: value.generatedAt,
      value,
    });
  } catch (error) {
    const code =
      typeof error === 'object' && error !== null && 'code' in error ? String(error.code) : '';
    sendJson(res, code === 'ENOENT' ? 200 : 500, {
      missing: code === 'ENOENT',
      error: code === 'ENOENT' ? 'Report not found.' : 'Report could not be read.',
    });
  }
}

function isWorkspaceReport(value: string | null): value is keyof typeof WORKSPACE_REPORTS {
  return value === 'refactor-coupling' || value === 'context-evidence';
}

function sendJson(res: ServerResponse, statusCode: number, payload: unknown) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}
