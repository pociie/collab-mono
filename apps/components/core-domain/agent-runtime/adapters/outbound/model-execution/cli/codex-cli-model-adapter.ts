import type {
  WorkflowAIStreamEvent,
  WorkflowAITraceEvent,
} from '../../../../application/ports/outbound/workflow-ai-client.js';
import type { CliCommand } from '../cli-command-runner.js';
import { normalizedToolPolicy } from '../tool-policy-prompt.js';
import type {
  CliModelAdapter,
  CliStructuredCommandInput,
  CliTextCommandInput,
  CliStreamInput,
} from './cli-model-adapter.js';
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
  exitCode?: number;
  status?: string;
};
type CodexEvent = {
  type: string;
  item?: CodexItem;
};

function codexExecutable(): string {
  return process.env['COLLAB_CODEX_CLI'] ?? 'codex';
}

function codexCommand(executable: string, input: CliTextCommandInput, json: boolean): CliCommand {
  return {
    profile: 'codex_model',
    policyVersion: 'g2-a1-v1',
    executable,
    args: json
      ? ['exec', '--json', '--model', input.model, '-']
      : ['exec', '--model', input.model, '-'],
    stdin: input.prompt,
    cwd: input.sandbox.workspaceRoot,
    sandbox: input.sandbox,
  };
}

function codexStructuredCommand(executable: string, input: CliStructuredCommandInput): CliCommand {
  return {
    profile: 'codex_model',
    policyVersion: 'g2-a1-v1',
    executable,
    args: ['exec', '--model', input.model, '-'],
    stdin: input.prompt,
    cwd: input.sandbox.workspaceRoot,
    sandbox: input.sandbox,
  };
}

function codexItemToTraceEvent(
  item: CodexItem,
  policy = normalizedToolPolicy(undefined),
): WorkflowAIStreamEvent | null {
  const text = item.content ?? item.text;
  switch (item.type) {
    case 'reasoning':
      return text ? { type: 'reasoning_summary_delta', text } : null;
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
    const policy = normalizedToolPolicy(input.chatInput.toolPolicy);
    const command = this.commandForText(input);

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

        if ((parsed.type === 'item' || parsed.type === 'item.completed') && parsed.item) {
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

    yield { type: 'completed', text: finalText };
  }
}
