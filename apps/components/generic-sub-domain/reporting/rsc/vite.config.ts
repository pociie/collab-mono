import { defineConfig, isRunnableDevEnvironment } from 'vite';
import type { Plugin } from 'vite';
import rsc from '@vitejs/plugin-rsc';
import path from 'path';
import { Readable } from 'node:stream';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { ReadableStream as NodeReadableStream } from 'node:stream/web';

const APPS_ROOT = path.resolve(__dirname, '../../../../');
const SERVICES = path.resolve(APPS_ROOT, 'components/generic-sub-domain');
const PLUGINS = path.resolve(APPS_ROOT, 'plugins');

const RSC_PORT = Number(process.env['REPORT_RSC_PORT'] ?? 13004);

type RscHandler = (request: Request) => Promise<Response>;

function toWebRequest(req: IncomingMessage & { originalUrl?: string }): Request {
  const host = req.headers.host ?? '127.0.0.1';
  const url = new URL(req.originalUrl ?? req.url ?? '/', `http://${host}`);
  const headers = new Headers();
  Object.entries(req.headers).forEach(([key, value]) => {
    if (Array.isArray(value)) value.forEach(v => headers.append(key, v));
    else if (value !== undefined) headers.set(key, value);
  });
  return new Request(url, { method: req.method, headers });
}

async function sendWebResponse(response: Response, res: ServerResponse) {
  res.statusCode = response.status;
  response.headers.forEach((value, key) => res.setHeader(key, value));
  if (!response.body) {
    res.end();
    return;
  }
  await new Promise<void>((resolve, reject) => {
    const readable = Readable.fromWeb(response.body as NodeReadableStream);
    readable.pipe(res, { end: true });
    readable.on('error', reject);
    res.on('finish', resolve);
    res.on('error', reject);
  });
}

function reportRscEndpoint(): Plugin {
  const entry = path.resolve(__dirname, './entry.rsc.tsx');
  return {
    name: 'report-rsc-endpoint',
    configureServer(server) {
      server.middlewares.use('/health', (_req, res) => {
        res.statusCode = 200;
        res.setHeader('content-type', 'application/json; charset=utf-8');
        res.end(JSON.stringify({ status: 'ok', service: 'report-rsc' }));
      });
      server.middlewares.use('/report.rsc', async (req, res, next) => {
        try {
          const env = server.environments.rsc;
          if (!isRunnableDevEnvironment(env)) throw new Error('RSC environment is not runnable');
          const mod = (await env.runner.import(entry)) as { default: RscHandler };
          await sendWebResponse(await mod.default(toWebRequest(req as IncomingMessage)), res);
        } catch (err) {
          next(err);
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [reportRscEndpoint(), ...(rsc({ serverHandler: false }) as unknown as Plugin[])],
  server: { port: RSC_PORT, cors: false },
  environments: {
    rsc: {
      build: { rollupOptions: { input: { index: path.resolve(__dirname, './entry.rsc.tsx') } } },
    },
    client: {
      build: { rollupOptions: { input: { index: path.resolve(__dirname, './client.ts') } } },
    },
  },
  resolve: {
    alias: {
      '@collab/service-reporting/client': path.resolve(SERVICES, 'reporting/client.ts'),
      '@collab/service-reporting': path.resolve(SERVICES, 'reporting/index.ts'),
      '@collab/plugin-report-viewer': path.resolve(PLUGINS, 'report-viewer/index.ts'),
      '@collab/plugin-design-editor': path.resolve(PLUGINS, 'design-editor/index.ts'),
    },
  },
  ssr: {
    external: ['@grpc/grpc-js', '@grpc/proto-loader'],
  },
});
