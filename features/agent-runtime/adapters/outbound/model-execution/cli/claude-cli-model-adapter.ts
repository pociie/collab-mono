import type {
  WorkflowAIChatInput,
  WorkflowAIStreamEvent,
} from '../../../../application/ports/outbound/workflow-ai-client.js';
import type {
  CliCommand,
} from '../cli-command-runner.js';
import {
  normalizedToolPolicy,
} from '../tool-policy-prompt.js';
import type {
  CliModelAdapter,
  CliStructuredCommandInput,
  CliTextCommandInput,
  CliStreamInput,
} from './cli-model-adapter.js';
import {
  parseJsonFromCliOutput,
  stripTerminalControls,
  summarizeUnknown,
} from './cli-output-codec.js';

type ClaudeContentBlock =
  | { type: 'text'; text: string }
  | { type: 'thinking'; thinking: string }
  | { type: 'tool_use'; id: string; name: string; input: unknown }
  | { type: 'tool_result'; tool_use_id?: string; content?: unknown; is_error?: boolean };

type ClaudeStreamJsonEvent =
  | { type: 'system'; subtype: string; model?: string; session_id?: string }
  | { type: 'assistant'; message: { content: ClaudeContentBlock[] }; session_id?: string }
  | { type: 'result'; subtype: string; result?: string; is_error?: boolean; session_id?: string }
  | { type: 'user'; message?: { content?: ClaudeContentBlock[] }; session_id?: string };

function claudeExecutable(): string {
  return process.env['COLLAB_CLAUDE_CLI'] ?? 'claude';
}

function claudePrintCommand(
  prompt: string,
  sandbox: CliTextCommandInput['sandbox'],
): CliCommand {
  return {
    executable: claudeExecutable(),
    args: ['-p'],
    stdin: prompt,
    cwd: sandbox.workspaceRoot,
    sandbox,
  };
}

function claudeStreamCommand(
  prompt: string,
  input: WorkflowAIChatInput,
  sandbox: CliTextCommandInput['sandbox'],
): CliCommand {
  const policy = normalizedToolPolicy(input.toolPolicy);
  const providerToolsAllowed = policy.providerNativeTools === 'allowed';
  const shellBlocked = policy.shellCommand === 'disabled';
  const roots = [...new Set(sandbox.readRoots.map(root => root.trim()).filter(Boolean))];
  const disallowedTools = shellBlocked ? ['--disallowedTools', 'Bash'] : [];

  return {
    executable: claudeExecutable(),
    args: [
      '-p',
      '--verbose',
      '--output-format',
      'stream-json',
      '--include-partial-messages',
      ...(providerToolsAllowed
        ? ['--tools', 'default', '--permission-mode', 'auto', ...disallowedTools]
        : []),
      ...roots.flatMap(root => ['--add-dir', root]),
    ],
    stdin: prompt,
    cwd: sandbox.workspaceRoot,
    sandbox,
  };
}

export class ClaudeCliModelAdapter implements CliModelAdapter {
  readonly tool = 'claude' as const;

  commandForText(input: CliTextCommandInput): CliCommand {
    return claudePrintCommand(input.prompt, input.sandbox);
  }

  commandForStructured(input: CliStructuredCommandInput): CliCommand {
    return claudePrintCommand(input.prompt, input.sandbox);
  }

  commandForStructuredRepair(input: CliStructuredCommandInput): CliCommand {
    return claudePrintCommand(input.prompt, input.sandbox);
  }

  decodeTextResult(result: { readonly stdout: string }): string {
    return stripTerminalControls(result.stdout).trim();
  }

  decodeStructuredResult<T>(result: { readonly stdout: string }): T {
    return parseJsonFromCliOutput<T>(result.stdout);
  }

  async *streamText(input: CliStreamInput): AsyncIterable<WorkflowAIStreamEvent> {
    const command = claudeStreamCommand(input.prompt, input.chatInput, input.sandbox);
    let lineBuffer = '';
    let finalText = '';
    let prevText = '';
    let prevThinking = '';
    let stderrAccumulated = '';
    const toolNamesById = new Map<string, string>();

    for await (const chunk of input.runner.stream!(command)) {
      if (chunk.kind === 'stderr') {
        stderrAccumulated += chunk.chunk;
        continue;
      }
      lineBuffer += chunk.chunk;

      const lines = lineBuffer.split('\n');
      lineBuffer = lines.pop() ?? '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;

        let parsed: ClaudeStreamJsonEvent;
        try { parsed = JSON.parse(trimmed) as ClaudeStreamJsonEvent; }
        catch { continue; }

        if (parsed.type === 'assistant' && parsed.message?.content) {
          let currentText = '';
          let currentThinking = '';

          for (const block of parsed.message.content) {
            if (block.type === 'text') currentText += block.text;
            else if (block.type === 'thinking') currentThinking += block.thinking;
            else if (block.type === 'tool_use') {
              if (toolNamesById.has(block.id)) continue;
              toolNamesById.set(block.id, block.name);
              if (/^(bash|shell|terminal)$/i.test(block.name)) {
                yield {
                  type: 'trace_event',
                  event: {
                    type: 'terminal',
                    command: summarizeUnknown(block.input) || block.name,
                    status: 'running',
                    policy: 'allowed',
                  },
                };
              } else {
                yield {
                  type: 'trace_event',
                  event: {
                    type: 'tool',
                    toolName: block.name,
                    status: 'running',
                    summary: summarizeUnknown(block.input),
                  },
                };
              }
            }
          }

          if (currentThinking.length > prevThinking.length) {
            const delta = currentThinking.slice(prevThinking.length);
            prevThinking = currentThinking;
            yield { type: 'reasoning_summary_delta', text: delta };
          }
          if (currentText.length > prevText.length) {
            const delta = currentText.slice(prevText.length);
            prevText = currentText;
            finalText = currentText;
            yield { type: 'text_delta', text: delta };
          }
        } else if (parsed.type === 'user' && parsed.message?.content) {
          for (const block of parsed.message.content) {
            if (block.type !== 'tool_result') continue;
            const toolName = block.tool_use_id
              ? toolNamesById.get(block.tool_use_id) ?? 'tool'
              : 'tool';
            if (/^(bash|shell|terminal)$/i.test(toolName)) {
              yield {
                type: 'trace_event',
                event: {
                  type: 'terminal',
                  command: toolName,
                  status: block.is_error ? 'failed' : 'success',
                  stdout: block.is_error ? undefined : summarizeUnknown(block.content),
                  stderr: block.is_error ? summarizeUnknown(block.content) : undefined,
                  policy: 'allowed',
                },
              };
            } else {
              yield {
                type: 'trace_event',
                event: {
                  type: 'tool',
                  toolName,
                  status: block.is_error ? 'failed' : 'success',
                  summary: summarizeUnknown(block.content),
                },
              };
            }
          }
        } else if (parsed.type === 'result') {
          if (parsed.is_error) {
            throw new Error(`Claude CLI 오류: ${(parsed.result ?? stderrAccumulated.trim()) || '알 수 없는 오류'}`);
          }
          if (parsed.result && parsed.result.length > finalText.length) {
            finalText = parsed.result;
          }
          break;
        }
      }
    }

    if (!finalText) {
      throw new Error(stderrAccumulated.trim() || 'Claude CLI 응답이 비어 있습니다.');
    }
    yield { type: 'completed', text: finalText };
  }
}
