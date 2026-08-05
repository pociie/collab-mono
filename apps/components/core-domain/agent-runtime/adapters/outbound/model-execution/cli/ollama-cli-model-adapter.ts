import type {
  WorkflowAIReasoningEffort,
  WorkflowAIStreamEvent,
} from '../../../../application/ports/outbound/workflow-ai-client.js';
import type { CliCommand } from '../cli-command-runner.js';
import type {
  CliModelAdapter,
  CliStructuredCommandInput,
  CliTextCommandInput,
  CliStreamInput,
} from './cli-model-adapter.js';
import {
  isOllamaCliError,
  isTerminalNoise,
  parseJsonFromCliOutput,
  splitOllamaThinking,
  stderrTraceChunks,
  stripTerminalControls,
} from './cli-output-codec.js';

function ollamaExecutable(): string {
  return process.env['COLLAB_OLLAMA_CLI'] ?? 'ollama';
}

function ollamaThinkLevel(effort?: WorkflowAIReasoningEffort): string {
  return effort ?? 'medium';
}

function optionSafeOllamaPrompt(prompt: string): string {
  return prompt.startsWith('-') ? `\n${prompt}` : prompt;
}

function ollamaCommand(executable: string, input: CliTextCommandInput): CliCommand {
  const flags = [
    '--nowordwrap',
    `--think=${ollamaThinkLevel(input.chatInput.reasoningEffort)}`,
    '--experimental=false',
    '--experimental-websearch=false',
    '--experimental-yolo=false',
  ];

  return {
    profile: 'ollama_model',
    policyVersion: 'g2-a1-v1',
    executable,
    args: ['run', ...flags, input.model, optionSafeOllamaPrompt(input.prompt)],
    env: {
      TERM: 'dumb',
      NO_COLOR: '1',
      OLLAMA_NOHISTORY: '1',
    },
    cwd: input.sandbox.workspaceRoot,
    sandbox: input.sandbox,
  };
}

function ollamaStructuredCommand(executable: string, input: CliStructuredCommandInput): CliCommand {
  return {
    profile: 'ollama_model',
    policyVersion: 'g2-a1-v1',
    executable,
    args: [
      'run',
      '--nowordwrap',
      `--think=${ollamaThinkLevel()}`,
      '--experimental=false',
      '--experimental-websearch=false',
      '--experimental-yolo=false',
      input.model,
      optionSafeOllamaPrompt(input.prompt),
    ],
    env: {
      TERM: 'dumb',
      NO_COLOR: '1',
      OLLAMA_NOHISTORY: '1',
    },
    cwd: input.sandbox.workspaceRoot,
    sandbox: input.sandbox,
  };
}

export class OllamaCliModelAdapter implements CliModelAdapter {
  readonly tool = 'ollama' as const;
  readonly executable = ollamaExecutable();

  commandForText(input: CliTextCommandInput): CliCommand {
    return ollamaCommand(this.executable, input);
  }

  commandForStructured(input: CliStructuredCommandInput): CliCommand {
    return ollamaStructuredCommand(this.executable, input);
  }

  commandForStructuredRepair(input: CliStructuredCommandInput): CliCommand {
    return ollamaStructuredCommand(this.executable, input);
  }

  decodeTextResult(result: { readonly stdout: string; readonly stderr: string }): string {
    const cleanedStdout = stripTerminalControls(result.stdout).trim();
    return splitOllamaThinking(cleanedStdout).visible.trim();
  }

  decodeStructuredResult<T>(result: { readonly stdout: string }): T {
    return parseJsonFromCliOutput<T>(result.stdout);
  }

  async *streamText(input: CliStreamInput): AsyncIterable<WorkflowAIStreamEvent> {
    const command = this.commandForText(input);
    let stdout = '';
    let emittedVisibleLength = 0;
    let emittedThinkingLength = 0;
    let stderrAccumulated = '';
    let stderrBuffer = '';
    const eventsFromOllamaModelChunk = (chunk: string): WorkflowAIStreamEvent[] => {
      const events: WorkflowAIStreamEvent[] = [];
      stdout += stripTerminalControls(chunk);
      const parsed = splitOllamaThinking(stdout);
      const thinking = stripTerminalControls(parsed.thinking);
      if (thinking.length > emittedThinkingLength) {
        const delta = thinking.slice(emittedThinkingLength);
        emittedThinkingLength = thinking.length;
        if (delta.trim()) events.push({ type: 'reasoning_summary_delta', text: delta });
      }
      const visible = stripTerminalControls(parsed.visible);
      if (visible.length > emittedVisibleLength) {
        const delta = visible.slice(emittedVisibleLength);
        emittedVisibleLength = visible.length;
        if (delta.trim()) events.push({ type: 'text_delta', text: delta });
      }
      return events;
    };

    for await (const event of input.runner.stream!(command, input.cancellationSignal)) {
      if (event.kind === 'stdout') {
        for (const outputEvent of eventsFromOllamaModelChunk(event.chunk)) yield outputEvent;
        continue;
      }

      const cleanStderr = stripTerminalControls(event.chunk);
      if (isTerminalNoise(cleanStderr)) continue;

      if (!isOllamaCliError(cleanStderr)) {
        for (const outputEvent of eventsFromOllamaModelChunk(cleanStderr)) yield outputEvent;
        continue;
      }

      stderrAccumulated += cleanStderr;
      stderrBuffer += cleanStderr;
      for (const line of stderrTraceChunks(stderrBuffer)) {
        yield {
          type: 'trace_event',
          event: { type: 'step', label: line },
        };
      }
      stderrBuffer = '';
    }

    const text = splitOllamaThinking(stdout).visible.trim();
    if (!text) {
      throw new Error(
        stripTerminalControls(stderrAccumulated).trim() || 'CLI 응답이 비어 있습니다.',
      );
    }
    yield { type: 'completed', text };
  }
}
