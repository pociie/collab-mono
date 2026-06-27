import { defineConfig, isRunnableDevEnvironment } from 'vite';
import type { Plugin } from 'vite';
import rsc from '@vitejs/plugin-rsc';
import path from 'path';
import { Readable } from 'node:stream';
import type { IncomingMessage, ServerResponse } from 'node:http';

// __dirname은 Vite가 config를 로드하는 CJS 컨텍스트에서 제공됩니다.
const ROOT = path.resolve(__dirname, '../../../../');
const FEATURES = path.resolve(ROOT, 'features');
const WEB_SRC = path.resolve(ROOT, 'apps/web/react/src');
const RSC_PORT = Number(process.env['WORKSPACE_RSC_PORT'] ?? 13002);

type RscHandler = (request: Request) => Promise<Response>;

function toWebRequest(req: IncomingMessage & { originalUrl?: string }): Request {
  const host = req.headers.host ?? '127.0.0.1';
  const url = new URL(req.originalUrl ?? req.url ?? '/', `http://${host}`);
  const headers = new Headers();
  Object.entries(req.headers).forEach(([key, value]) => {
    if (Array.isArray(value)) {
      value.forEach(v => headers.append(key, v));
    } else if (value !== undefined) {
      headers.set(key, value);
    }
  });
  return new Request(url, { method: req.method, headers });
}

async function sendWebResponse(response: Response, res: ServerResponse) {
  res.statusCode = response.status;
  response.headers.forEach((value, key) => res.setHeader(key, value));
  if (!response.body) { res.end(); return; }
  await new Promise<void>((resolve, reject) => {
    const readable = Readable.fromWeb(
      response.body as import('node:stream/web').ReadableStream,
    );
    readable.pipe(res, { end: true });
    readable.on('error', reject);
    res.on('finish', resolve);
    res.on('error', reject);
  });
}

function workspaceRscPlugin(): Plugin {
  const entry = path.resolve(__dirname, './entry.rsc.tsx');

  async function runEntry(req: IncomingMessage, res: ServerResponse, next: (err?: unknown) => void, server: { environments: { rsc: unknown } }) {
    try {
      const env = server.environments.rsc;
      if (!isRunnableDevEnvironment(env)) {
        throw new Error('RSC environment is not runnable');
      }
      const mod = await env.runner.import(entry) as { default: RscHandler };
      await sendWebResponse(await mod.default(toWebRequest(req as IncomingMessage & { originalUrl?: string })), res);
    } catch (err) {
      next(err);
    }
  }

  return {
    name: 'workspace-rsc-endpoint',
    configureServer(server) {
      server.middlewares.use('/workspace.rsc', (req, res, next) =>
        runEntry(req, res, next, server),
      );
      server.middlewares.use('/workspace/project-snapshot', (req, res, next) =>
        runEntry(req, res, next, server),
      );
    },
  };
}

export default defineConfig({
  plugins: [
    workspaceRscPlugin(),
    ...(rsc({ serverHandler: false }) as unknown as Plugin[]),
  ],
  server: {
    port: RSC_PORT,
    cors: true,
  },
  environments: {
    rsc: {
      build: {
        rollupOptions: {
          input: { index: path.resolve(__dirname, './entry.rsc.tsx') },
        },
      },
    },
    client: {
      build: {
        rollupOptions: {
          input: { index: path.resolve(__dirname, './client.ts') },
        },
      },
    },
  },
  resolve: {
    alias: {
      // dev 모드에서 dist 빌드 없이 TypeScript 소스를 직접 사용
      // '@/' — 'use client' 플러그인 컴포넌트(CandidateExtractionBar 등)가 web app
      // 스토어/워크플로를 참조할 수 있도록 웹앱 src 경로를 클라이언트 환경에서 해석
      '@/': WEB_SRC + '/',
      '@collab/feature-workspace-model/rsc':                  path.resolve(FEATURES, 'workspace-model/rsc.ts'),
      '@collab/feature-workspace-model/react':                path.resolve(FEATURES, 'workspace-model/react.ts'),
      '@collab/feature-workspace-model':                      path.resolve(FEATURES, 'workspace-model/index.ts'),
      '@collab/workspace-contracts/client':               path.resolve(ROOT, 'services/workspace-contracts/client.ts'),
      '@collab/workspace-contracts':                      path.resolve(ROOT, 'services/workspace-contracts/index.ts'),
      '@collab/team-contracts/client':                    path.resolve(ROOT, 'services/team-contracts/client.ts'),
      '@collab/team-contracts':                           path.resolve(ROOT, 'services/team-contracts/index.ts'),
      '@collab/service-plugin-catalog/engine':         path.resolve(ROOT, 'services/plugin-catalog/engine.ts'),
      '@collab/service-plugin-catalog':                path.resolve(ROOT, 'services/plugin-catalog/index.ts'),
      '@collab/plugin-document-viewer':                 path.resolve(ROOT, 'plugins/document-viewer/index.ts'),
      '@collab/plugin-report-viewer':                   path.resolve(ROOT, 'plugins/report-viewer/index.ts'),
      '@collab/plugin-design-editor':                   path.resolve(ROOT, 'plugins/design-editor/index.ts'),
    },
  },
});
