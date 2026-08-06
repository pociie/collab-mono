import type { IncomingMessage, ServerResponse } from 'node:http';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import type { Connect } from 'vite';
import { isSafeDesignEditorTool, SAFE_DESIGN_EDITOR_TOOLS } from './mcpToolRouter';
import {
  createCollabAgentMcpServerParams,
  ensureCollabAgentMcpServerBuilt,
  type DesignEditorMcpLaunchEnvironment,
  type DesignEditorMcpSessionIdentity,
} from './spawnCollabAgentMcp';
import {
  InvalidDesignEditorToolScopeError,
  InvalidDesignEditorToolSessionError,
  type DesignEditorToolSessionRegistry,
} from './designEditorToolSessionRegistry';
import { requireAuthenticatedToolSession } from './authenticatedToolSession';

interface BridgeOptions {
  repoRoot: string;
  launchEnvironment?: DesignEditorMcpLaunchEnvironment;
  sessionRegistry?: DesignEditorToolSessionRegistry;
}

interface BridgeRequest {
  tool?: string;
  arguments?: Record<string, unknown>;
}

interface RawToolResult {
  isError?: boolean;
  content?: Array<{ type?: string; text?: string }>;
}

interface McpConnection {
  client: Client;
  isolatedHome: string;
}

export type DesignEditorBridgeMiddleware = Connect.HandleFunction & {
  dispose(): Promise<void>;
};

export type SafeDesignEditorToolCaller = ((
  tool: string,
  toolArguments: Record<string, unknown>,
) => Promise<ReturnTypePayload>) & {
  dispose(): Promise<void>;
};

interface ReturnTypePayload {
  ok: boolean;
  tool: string;
  payload: ParsedToolPayload;
  rawResult: RawToolResult;
}

export interface ParsedToolPayload {
  ok?: boolean;
  summary: string;
  data?: unknown;
  nextActions?: string[];
}

export function createDesignEditorBridgeMiddleware(
  options: BridgeOptions,
): DesignEditorBridgeMiddleware {
  const callTool = options.sessionRegistry
    ? undefined
    : createPersistentSafeDesignEditorToolCaller(options.repoRoot, {
        launchEnvironment: options.launchEnvironment,
      });
  const middleware: Connect.HandleFunction = async (req: IncomingMessage, res: ServerResponse) => {
    if (req.method !== 'POST') {
      sendJson(res, 405, {
        ok: false,
        summary: 'Only POST is supported for the design editor MCP bridge.',
        data: { allowedTools: SAFE_DESIGN_EDITOR_TOOLS },
      });
      return;
    }

    try {
      const body = await readJsonBody<BridgeRequest>(req);
      const tool = body.tool ?? '';
      if (!isSafeDesignEditorTool(tool)) {
        sendJson(res, 403, {
          ok: false,
          summary: `Unsupported or source-apply-unsafe design editor tool: ${tool || '(missing)'}`,
          data: { allowedTools: SAFE_DESIGN_EDITOR_TOOLS },
        });
        return;
      }

      const sessionId = options.sessionRegistry
        ? requireAuthenticatedToolSession(req, options.sessionRegistry)
        : undefined;
      const result = options.sessionRegistry
        ? await options.sessionRegistry.call(sessionId!, tool, body.arguments ?? {})
        : await callTool!(tool, body.arguments ?? {});
      sendJson(res, 200, result);
    } catch (error) {
      sendJson(
        res,
        error instanceof InvalidDesignEditorToolSessionError
          ? 401
          : error instanceof InvalidDesignEditorToolScopeError
            ? 403
            : 500,
        {
        ok: false,
        summary: error instanceof Error ? error.message : String(error),
        },
      );
    }
  };
  return Object.assign(middleware, {
    dispose: () => callTool?.dispose() ?? Promise.resolve(),
  });
}

export function createPersistentSafeDesignEditorToolCaller(
  repoRoot: string,
  options: {
    launchEnvironment?: DesignEditorMcpLaunchEnvironment;
    sessionIdentity?: DesignEditorMcpSessionIdentity;
  } = {},
): SafeDesignEditorToolCaller {
  let connection: Promise<McpConnection> | undefined;
  let disposed = false;

  const connect = async () => {
    if (disposed) throw new Error('Design Editor MCP bridge has been disposed.');
    await ensureCollabAgentMcpServerBuilt(repoRoot);
    const isolatedHome = await mkdtemp(join(tmpdir(), 'collab-design-editor-mcp-'));
    const transport = new StdioClientTransport({
      ...createCollabAgentMcpServerParams(repoRoot, {
        isolatedHome,
        launchEnvironment: options.launchEnvironment,
        sessionIdentity: options.sessionIdentity,
      }),
      stderr: 'pipe',
    });
    const client = new Client({
      name: 'collab-design-editor-tool-ui',
      version: '0.1.0',
    });
    try {
      await client.connect(transport);
      drainChildStderr(transport);
      return { client, isolatedHome };
    } catch (error) {
      await client.close().catch(() => undefined);
      await rm(isolatedHome, { recursive: true, force: true });
      throw error;
    }
  };

  const call = async (tool: string, toolArguments: Record<string, unknown>) => {
    connection ??= connect().catch(error => {
      connection = undefined;
      throw error;
    });
    const { client } = await connection;
    const rawResult = (await client.callTool({ name: tool, arguments: toolArguments }, undefined, {
      timeout: designEditorToolTimeoutMs(tool, options.launchEnvironment),
    })) as RawToolResult;
    const payload = parseToolPayload(rawResult);
    return {
      ok: !rawResult.isError && payload.ok !== false,
      tool,
      payload,
      rawResult,
    };
  };

  return Object.assign(call, {
    async dispose() {
      disposed = true;
      const activeConnection = connection;
      connection = undefined;
      if (!activeConnection) return;
      const { client, isolatedHome } = await activeConnection.catch(() => ({
        client: undefined,
        isolatedHome: undefined,
      }));
      await client?.close().catch(() => undefined);
      if (isolatedHome) await rm(isolatedHome, { recursive: true, force: true });
    },
  });
}

export async function callSafeDesignEditorTool(
  repoRoot: string,
  tool: string,
  toolArguments: Record<string, unknown>,
  options: { launchEnvironment?: DesignEditorMcpLaunchEnvironment } = {},
) {
  await ensureCollabAgentMcpServerBuilt(repoRoot);
  const isolatedHome = await mkdtemp(join(tmpdir(), 'collab-design-editor-mcp-'));
  const transport = new StdioClientTransport({
    ...createCollabAgentMcpServerParams(repoRoot, {
      isolatedHome,
      launchEnvironment: options.launchEnvironment,
    }),
    stderr: 'pipe',
  });
  const client = new Client({ name: 'collab-design-editor-tool-ui', version: '0.1.0' });

  try {
    await client.connect(transport);
    drainChildStderr(transport);
    const rawResult = (await client.callTool({ name: tool, arguments: toolArguments }, undefined, {
      timeout: designEditorToolTimeoutMs(tool, options.launchEnvironment),
    })) as RawToolResult;
    const payload = parseToolPayload(rawResult);
    return {
      ok: !rawResult.isError && payload.ok !== false,
      tool,
      payload,
      rawResult,
    };
  } finally {
    await client.close().catch(() => undefined);
    await rm(isolatedHome, { recursive: true, force: true });
  }
}

export function designEditorToolTimeoutMs(
  tool: string,
  environment: Partial<Pick<NodeJS.ProcessEnv, 'COLLAB_DESIGN_EDITOR_IMAGE_TIMEOUT_MS'>> = {},
): number {
  if (tool !== 'designEditor.generateDesignVariants') return 20_000;
  const configured = Number(environment.COLLAB_DESIGN_EDITOR_IMAGE_TIMEOUT_MS);
  const providerTimeout =
    Number.isFinite(configured) && configured > 0 ? Math.min(configured, 600_000) : 180_000;
  return providerTimeout + 15_000;
}

function drainChildStderr(transport: StdioClientTransport) {
  // The SDK exposes a PassThrough when stderr is piped. Attaching a data
  // listener prevents a verbose child from filling the pipe and deadlocking.
  transport.stderr?.on('data', () => undefined);
}

function parseToolPayload(rawResult: RawToolResult): ParsedToolPayload {
  const text = rawResult.content?.find(item => item.type === 'text')?.text;
  if (!text) {
    return { ok: false, summary: 'MCP tool returned no text payload.' };
  }
  try {
    return JSON.parse(text) as ParsedToolPayload;
  } catch {
    return { ok: false, summary: 'MCP tool returned a non-JSON text payload.', data: { text } };
  }
}

async function readJsonBody<T>(req: IncomingMessage): Promise<T> {
  const chunks: Buffer[] = [];
  let byteLength = 0;
  for await (const chunk of req) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    byteLength += buffer.byteLength;
    if (byteLength > 1_048_576) {
      throw new Error('Design Editor MCP bridge request exceeds the 1 MiB limit.');
    }
    chunks.push(buffer);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  return (raw ? JSON.parse(raw) : {}) as T;
}

function sendJson(res: ServerResponse, statusCode: number, payload: unknown) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload, null, 2));
}
