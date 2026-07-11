import type { IncomingMessage, ServerResponse } from 'node:http';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import type { Connect } from 'vite';
import { isSafeDesignEditorTool, SAFE_DESIGN_EDITOR_TOOLS } from './mcpToolRouter';
import { createCollabAgentMcpServerParams, ensureCollabAgentMcpServerBuilt } from './spawnCollabAgentMcp';

interface BridgeOptions {
  repoRoot: string;
}

interface BridgeRequest {
  tool?: string;
  arguments?: Record<string, unknown>;
}

interface RawToolResult {
  isError?: boolean;
  content?: Array<{ type?: string; text?: string }>;
}

interface ParsedToolPayload {
  ok?: boolean;
  summary: string;
  data?: unknown;
  nextActions?: string[];
}

export function createDesignEditorBridgeMiddleware(options: BridgeOptions): Connect.HandleFunction {
  return async (req: IncomingMessage, res: ServerResponse) => {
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

      const result = await callSafeDesignEditorTool(options.repoRoot, tool, body.arguments ?? {});
      sendJson(res, 200, result);
    } catch (error) {
      sendJson(res, 500, {
        ok: false,
        summary: error instanceof Error ? error.message : String(error),
      });
    }
  };
}

async function callSafeDesignEditorTool(
  repoRoot: string,
  tool: string,
  toolArguments: Record<string, unknown>,
) {
  await ensureCollabAgentMcpServerBuilt(repoRoot);
  const transport = new StdioClientTransport({
    ...createCollabAgentMcpServerParams(repoRoot),
    stderr: 'pipe',
  });
  const client = new Client({ name: 'collab-design-editor-tool-ui', version: '0.1.0' });
  await client.connect(transport);

  try {
    const rawResult = await client.callTool(
      { name: tool, arguments: toolArguments },
      undefined,
      { timeout: tool === 'designEditor.generateDesignVariants' ? 150_000 : 20_000 },
    ) as RawToolResult;
    const payload = parseToolPayload(rawResult);
    return {
      ok: !rawResult.isError && payload.ok !== false,
      tool,
      payload,
      rawResult,
    };
  } finally {
    await client.close();
  }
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
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  return (raw ? JSON.parse(raw) : {}) as T;
}

function sendJson(res: ServerResponse, statusCode: number, payload: unknown) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload, null, 2));
}
