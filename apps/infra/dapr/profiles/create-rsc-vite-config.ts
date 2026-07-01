import { Readable } from 'node:stream';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { ReadableStream } from 'node:stream/web';
import path from 'node:path';
import { defineConfig, isRunnableDevEnvironment } from 'vite';
import type { Plugin, UserConfig } from 'vite';
import rsc from '@vitejs/plugin-rsc';

export interface RscViteConfigOptions {
  configDir: string;
  portEnv: string;
  defaultPort: number;
  routes: string[];
  serviceName: string;
  entry?: string;
  clientEntry?: string;
  aliases?: Record<string, string>;
}

type RscHandler = (request: Request) => Promise<Response>;
type RunnableRscEnvironment = Parameters<typeof isRunnableDevEnvironment>[0];

export function createRscViteConfig(options: RscViteConfigOptions): UserConfig {
  const entry = path.resolve(options.configDir, options.entry ?? './entry.rsc.tsx');
  const clientEntry = path.resolve(options.configDir, options.clientEntry ?? './client.ts');
  const port = Number(process.env[options.portEnv] ?? options.defaultPort);

  return defineConfig({
    plugins: [
      createRscEndpointPlugin({
        entry,
        routes: options.routes,
        serviceName: options.serviceName,
      }),
      ...(rsc({ serverHandler: false }) as unknown as Plugin[]),
    ],
    server: {
      port,
      cors: true,
    },
    environments: {
      rsc: {
        build: {
          rollupOptions: {
            input: { index: entry },
          },
        },
      },
      client: {
        build: {
          rollupOptions: {
            input: { index: clientEntry },
          },
        },
      },
    },
    resolve: {
      alias: options.aliases ?? {},
    },
  });
}

function createRscEndpointPlugin({
  entry,
  routes,
  serviceName,
}: {
  entry: string;
  routes: string[];
  serviceName: string;
}): Plugin {
  return {
    name: `${serviceName}-rsc-endpoint`,
    configureServer(server) {
      server.middlewares.use('/health', (_req, res) => {
        res.statusCode = 200;
        res.setHeader('content-type', 'application/json; charset=utf-8');
        res.end(JSON.stringify({ status: 'ok', service: serviceName }));
      });

      for (const route of routes) {
        server.middlewares.use(route, async (req, res, next) => {
          try {
            const env = server.environments['rsc'] as RunnableRscEnvironment;
            if (!isRunnableDevEnvironment(env)) {
              throw new Error('RSC environment is not runnable');
            }
            const mod = (await env.runner.import(entry)) as { default: RscHandler };
            const request = toWebRequest(req as IncomingMessage & { originalUrl?: string });
            await sendWebResponse(await mod.default(request), res);
          } catch (err) {
            next(err);
          }
        });
      }
    },
  };
}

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
  if (!response.body) {
    res.end();
    return;
  }

  await new Promise<void>((resolve, reject) => {
    const readable = Readable.fromWeb(response.body as ReadableStream);
    readable.pipe(res, { end: true });
    readable.on('error', reject);
    res.on('finish', resolve);
    res.on('error', reject);
  });
}
