import { defineConfig, isRunnableDevEnvironment } from 'vite';
import type { Plugin } from 'vite';
import rsc from '@vitejs/plugin-rsc';
import path from 'path';
import { Readable } from 'node:stream';
import type { IncomingMessage, ServerResponse } from 'node:http';

const ROOT = path.resolve(__dirname, '../../../../');
const FEATURES = path.resolve(ROOT, 'features');
const RSC_PORT = Number(process.env['TEAM_RSC_PORT'] ?? 13003);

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

function teamRscEndpoint(): Plugin {
  const entry = path.resolve(__dirname, './entry.rsc.tsx');

  return {
    name: 'team-rsc-endpoint',
    configureServer(server) {
      server.middlewares.use('/team.rsc', async (req, res, next) => {
        try {
          const env = server.environments.rsc;
          if (!isRunnableDevEnvironment(env)) {
            throw new Error('RSC environment is not runnable');
          }
          const mod = await env.runner.import(entry) as { default: RscHandler };
          await sendWebResponse(await mod.default(toWebRequest(req as IncomingMessage)), res);
        } catch (err) {
          next(err);
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [
    teamRscEndpoint(),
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
      '@collab/feature-team-collaboration/rsc':    path.resolve(FEATURES, 'team-collaboration/rsc.ts'),
      '@collab/feature-team-collaboration/react':  path.resolve(FEATURES, 'team-collaboration/react.ts'),
      '@collab/feature-team-collaboration':        path.resolve(FEATURES, 'team-collaboration/index.ts'),
      '@collab/team-contracts/client': path.resolve(ROOT, 'services/team-contracts/client.ts'),
      '@collab/team-contracts':        path.resolve(ROOT, 'services/team-contracts/index.ts'),
    },
  },
});
