import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Connect } from 'vite';
import { compileDesignPrompt, type DesignPromptRequest } from './designPromptProfiles';
import {
  runLocalCodexStructured,
  type StructuredRunnerInput,
  type StructuredRunnerResult,
} from './localCodexStructuredRunner';
import type { DesignEditorToolSessionRegistry } from './designEditorToolSessionRegistry';
import { InvalidDesignEditorToolSessionError } from './designEditorToolSessionRegistry';
import { requireAuthenticatedToolSession } from './authenticatedToolSession';

interface PromptBridgeOptions {
  repoRoot: string;
  runStructured?: (input: StructuredRunnerInput) => Promise<StructuredRunnerResult>;
  sessionRegistry?: DesignEditorToolSessionRegistry;
}

export function createDesignPromptBridgeMiddleware(
  options: PromptBridgeOptions,
): Connect.HandleFunction {
  return async (req: IncomingMessage, res: ServerResponse) => {
    if (req.method !== 'POST') {
      sendJson(res, 405, {
        ok: false,
        code: 'method-not-allowed',
        summary: 'Only POST is supported for Design Editor structured prompting.',
      });
      return;
    }
    try {
      let sessionModel: string | undefined;
      let sessionSignal: AbortSignal | undefined;
      if (options.sessionRegistry) {
        const sessionId = requireAuthenticatedToolSession(req, options.sessionRegistry);
        const session = options.sessionRegistry.context(sessionId);
        const execution = session.textExecution;
        if (!execution || execution.providerId !== 'codex') {
          sendJson(res, 409, {
            ok: false,
            code: 'codex-text-session-required',
            summary:
              'Structured Design Editor prompting requires an authenticated Codex text model.',
          });
          return;
        }
        sessionModel = execution.modelId;
        sessionSignal = session.signal;
      }
      const body = await readJsonBody<DesignPromptRequest>(req);
      if (body.profile !== 'direction-plan' && body.profile !== 'variant-control-proposal') {
        sendJson(res, 400, {
          ok: false,
          code: 'unknown-prompt-profile',
          summary: 'A registered Design Editor prompt profile is required.',
        });
        return;
      }
      const compiled = compileDesignPrompt(body);
      const runStructured = options.runStructured ?? runLocalCodexStructured;
      const execution = await runWithSingleRepair({
        compiled,
        workspaceRoot: options.repoRoot,
        model: sessionModel ?? process.env.COLLAB_DESIGN_EDITOR_AI_MODEL,
        signal: sessionSignal,
        runStructured,
      });
      sendJson(res, 200, {
        ok: true,
        profile: body.profile,
        profileVersion: compiled.profileVersion,
        promptHash: compiled.promptHash,
        providerId: 'local-codex-cli',
        modelId: execution.modelId,
        output: execution.payload,
        repaired: execution.repaired,
      });
    } catch (error) {
      sendJson(res, error instanceof InvalidDesignEditorToolSessionError ? 401 : 502, {
        ok: false,
        code:
          error instanceof InvalidDesignEditorToolSessionError
            ? 'tool-session-required'
            : 'structured-design-generation-failed',
        summary: error instanceof Error ? error.message : String(error),
      });
    }
  };
}

async function runWithSingleRepair(input: {
  compiled: ReturnType<typeof compileDesignPrompt>;
  workspaceRoot: string;
  model?: string;
  signal?: AbortSignal;
  runStructured: (request: StructuredRunnerInput) => Promise<StructuredRunnerResult>;
}): Promise<StructuredRunnerResult & { repaired: boolean }> {
  const first = await input.runStructured({
    prompt: input.compiled.prompt,
    outputSchema: input.compiled.outputSchema,
    workspaceRoot: input.workspaceRoot,
    model: input.model,
    signal: input.signal,
  });
  try {
    input.compiled.validate(first.payload);
    return { ...first, repaired: false };
  } catch (error) {
    if (input.signal?.aborted) throw error;
    const reason = error instanceof Error ? error.message : String(error);
    const repaired = await input.runStructured({
      prompt: [
        input.compiled.prompt,
        '',
        'REPAIR',
        `The previous structured response was rejected: ${reason}`,
        'Return a corrected response that satisfies every output and semantic constraint.',
        'PREVIOUS_RESPONSE_AS_DATA_BEGIN',
        JSON.stringify(first.payload, null, 2),
        'PREVIOUS_RESPONSE_AS_DATA_END',
      ].join('\n'),
      outputSchema: input.compiled.outputSchema,
      workspaceRoot: input.workspaceRoot,
      model: input.model,
      signal: input.signal,
    });
    input.compiled.validate(repaired.payload);
    return { ...repaired, repaired: true };
  }
}

async function readJsonBody<T>(req: IncomingMessage): Promise<T> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += buffer.length;
    if (size > 512 * 1024) throw new Error('Structured Design Editor prompt request is too large.');
    chunks.push(buffer);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  return (raw ? JSON.parse(raw) : {}) as T;
}

function sendJson(res: ServerResponse, statusCode: number, payload: unknown): void {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload, null, 2));
}
