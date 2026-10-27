import type {
  WorkflowAIStreamEvent,
  WorkflowAITraceEvent,
} from '../../../../application/ports/outbound/workflow-ai-client.js';
import {
  codexModelArguments,
  codexReadOnlyModelArguments,
} from '../../../../domain/tooling/runtime-host-invocation-policy.js';
import type { CliCommand } from '../cli-command-runner.js';
import { normalizedToolPolicy } from '../tool-policy-prompt.js';
import type {
  CliModelAdapter,
  CliStructuredCommandInput,
  CliTextCommandInput,
  CliStreamInput,
} from './cli-model-adapter.js';
import { codexHomeEnvironment } from './codex-cli-environment.js';
import { parseJsonFromCliOutput, stripTerminalControls } from './cli-output-codec.js';

type CodexItem = {
  type: string;
  content?: string;
  text?: string;
  summary?: string;
  path?: string;
  query?: string;
  tool?: string;
  name?: string;
  command?: string;
  cwd?: string;
  stdout?: string;
  stderr?: string;
  message?: string;
  exitCode?: number;
  status?: string;
};
type CodexEvent = {
  type: string;
  item?: CodexItem;
  message?: string;
};

function codexFailure(messages: readonly string[]): Error {
  const joined = messages.join('\n');
  if (/unknown feature flag/i.test(joined)) {
    return new Error('codex_model failed: unknown feature flag');
  }
  if (
    /model_not_found|model metadata.*not found|model is not supported|not supported.*model/i.test(
      joined,
    )
  ) {
    return new Error('codex_model failed: selected model is not supported');
  }
  return new Error('codex_model failed with a reported CLI error');
}

function codexExecutable(): string {
  return process.env['COLLAB_CODEX_CLI'] ?? 'codex';
}

function codexCommand(executable: string, input: CliTextCommandInput, json: boolean): CliCommand {
  const policy = normalizedToolPolicy(input.chatInput.toolPolicy);
  return {
    profile: 'codex_model',
    policyVersion: 'g2-a1-v1',
    executable,
    args: codexModelArguments({
      model: input.model,
      json,
      sandboxMode: input.sandbox.mode === 'workspace_write' ? 'workspace-write' : 'read-only',
      toolPolicy: policy,
      ...(input.chatInput.reasoningEffort
        ? { reasoningEffort: input.chatInput.reasoningEffort }
        : {}),
    }),
    env: codexHomeEnvironment(input.sandbox),
    stdin: input.prompt,
    cwd: input.sandbox.execution.cwd ?? input.sandbox.workspaceRoot,
    sandbox: input.sandbox,
  };
}

function codexStructuredCommand(executable: string, input: CliStructuredCommandInput): CliCommand {
  const nativeToolsAllowed = input.sandbox.execution.providerNativeTools === 'allowed';
  const workspaceEditAllowed = nativeToolsAllowed && input.sandbox.mode === 'workspace_write';
  return {
    profile: 'codex_model',
    policyVersion: 'g2-a1-v1',
    executable,
    args: nativeToolsAllowed
      ? codexModelArguments({
          model: input.model,
          json: false,
          sandboxMode: workspaceEditAllowed ? 'workspace-write' : 'read-only',
          toolPolicy: {
            webSearch: 'disabled',
            browserFetch: 'disabled',
            shellCommand: 'disabled',
            workspaceEdit: workspaceEditAllowed ? 'allowed' : 'disabled',
            providerNativeTools: 'allowed',
          },
        })
      : codexReadOnlyModelArguments({ model: input.model, json: false }),
    env: codexHomeEnvironment(input.sandbox),
    stdin: input.prompt,
    cwd: input.sandbox.execution.cwd ?? input.sandbox.workspaceRoot,
    sandbox: input.sandbox,
  };
}

function codexItemToTraceEvent(
  item: CodexItem,
  policy = normalizedToolPolicy(undefined),
): WorkflowAIStreamEvent | null {
  const text = item.content ?? item.text;
  switch (item.type) {
    case 'reasoning': {
      const summary = item.summary ?? text;
      return summary ? { type: 'reasoning_summary_delta', text: summary } : null;
    }
    case 'plan_update': {
      const ev: WorkflowAITraceEvent = {
        type: 'step',
        label: '계획 업데이트',
        content: item.summary,
      };
      return { type: 'trace_event', event: ev };
    }
    case 'command_execution': {
      const ev: WorkflowAITraceEvent = {
        type: 'terminal',
        command: item.command ?? item.summary ?? item.name ?? 'command',
        cwd: item.cwd,
        status:
          policy.shellCommand === 'disabled'
            ? 'blocked'
            : item.status === 'failed'
              ? 'failed'
              : 'success',
        stdout: item.stdout,
        stderr: item.stderr,
        exitCode: item.exitCode,
        policy: policy.shellCommand,
      };
      return { type: 'trace_event', event: ev };
    }
    case 'mcp_tool_call': {
      const toolName = item.name ?? item.tool ?? 'tool';
      const ev: WorkflowAITraceEvent = {
        type: 'tool',
        toolName,
        status: 'success',
        summary: item.summary,
      };
      return { type: 'trace_event', event: ev };
    }
    case 'file_change': {
      const ev: WorkflowAITraceEvent = {
        type: 'file',
        action: 'edited',
        count: 1,
        paths: item.path ? [item.path] : undefined,
      };
      return { type: 'trace_event', event: ev };
    }
    case 'web_search': {
      const ev: WorkflowAITraceEvent = {
        type: 'web',
        action: 'fetched',
        url: item.query ?? '',
        status: 'success',
      };
      return { type: 'trace_event', event: ev };
    }
    case 'agent_message':
      return text ? { type: 'text_delta', text } : null;
    default:
      return null;
  }
}

export class CodexCliModelAdapter implements CliModelAdapter {
  readonly tool = 'codex' as const;
  readonly executable = codexExecutable();

  commandForText(input: CliTextCommandInput): CliCommand {
    return codexCommand(this.executable, input, true);
  }

  commandForStructured(input: CliStructuredCommandInput): CliCommand {
    return codexStructuredCommand(this.executable, input);
  }

  commandForStructuredRepair(input: CliStructuredCommandInput): CliCommand {
    return codexStructuredCommand(this.executable, input);
  }

  decodeTextResult(result: { readonly stdout: string }): string {
    return stripTerminalControls(result.stdout).trim();
  }

  decodeStructuredResult<T>(result: { readonly stdout: string }): T {
    return parseJsonFromCliOutput<T>(result.stdout);
  }

  async *streamText(input: CliStreamInput): AsyncIterable<WorkflowAIStreamEvent> {
    let lineBuffer = '';
    let finalText = '';
    const cliErrors: string[] = [];
    const policy = normalizedToolPolicy(input.chatInput.toolPolicy);
    const command = this.commandForText(input);

    try {
      for await (const chunk of input.runner.stream!(command, input.cancellationSignal)) {
        if (chunk.kind !== 'stdout') continue;
        lineBuffer += chunk.chunk;

        const lines = lineBuffer.split('\n');
        lineBuffer = lines.pop() ?? '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed) continue;

          let parsed: CodexEvent;
          try {
            parsed = JSON.parse(trimmed) as CodexEvent;
          } catch {
            continue;
          }

          if (parsed.type === 'error' && parsed.message) {
            cliErrors.push(parsed.message);
          } else if ((parsed.type === 'item' || parsed.type === 'item.completed') && parsed.item) {
            if (parsed.item.type === 'error' && parsed.item.message) {
              cliErrors.push(parsed.item.message);
            }
            const event = codexItemToTraceEvent(parsed.item, policy);
            if (event) {
              if (event.type === 'text_delta') finalText += event.text ?? '';
              yield event;
            }
          } else if (parsed.type === 'turn_completed' || parsed.type === 'turn.completed') {
            break;
          }
        }
      }
    } catch (error) {
      if (cliErrors.length > 0) throw codexFailure(cliErrors);
      throw error;
    }

    if (cliErrors.length > 0 && !finalText) throw codexFailure(cliErrors);
    yield { type: 'completed', text: finalText };
  }
}
