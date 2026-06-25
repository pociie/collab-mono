import type {
  WorkflowAIChatInput,
  WorkflowAIClient,
  WorkflowAIClientInput,
  WorkflowAIReasoningEffort,
  WorkflowAIStreamEvent,
  WorkflowAITraceEvent,
} from '../../../application/ports/outbound/workflow-ai-client.js';
import type { CliCommand, CliCommandRunner } from './cli-command-runner.js';
import { withLocalAIContext } from './local-ai-context.js';
import { withLocalSkillContext } from './local-skill-context.js';
import { withLocalToolContext } from './local-tool-context.js';
import { normalizedToolPolicy, withToolPolicyInstructions } from './tool-policy-prompt.js';

export type CliModelTool = 'claude' | 'codex' | 'ollama';

export interface CliWorkflowAIClientOptions {
  readonly tool: CliModelTool;
  readonly model: string;
  readonly runner: CliCommandRunner;
}

function messagesToPrompt(input: WorkflowAIChatInput): string {
  const system = input.system ? `시스템 지시:\n${input.system}\n\n` : '';
  const language = [
    '언어 지침:',
    '- 사용자가 명시적으로 다른 언어를 요청하지 않는 한 한국어로 작성하세요.',
    '- 최종 답변뿐 아니라 표시 가능한 사고 과정, 추론 요약, 작업 계획도 한국어로 작성하세요.',
    '- Thinking 블록을 출력하는 모델이라면 Thinking 블록 안에서도 한국어 문장만 사용하세요.',
    '',
  ].join('\n');
  const reasoning = input.reasoningEffort
    ? `추론 강도: ${input.reasoningEffort}\n\n`
    : '';
  const history = input.messages
    .map(message => `${message.role === 'assistant' ? '어시스턴트' : '사용자'}:\n${message.content}`)
    .join('\n\n');

  return `${system}${language}${reasoning}${history}\n\n어시스턴트:`;
}

function structuredPrompt(input: WorkflowAIClientInput): string {
  return `${input.system}

User:
${input.user}

Return only JSON that matches this JSON Schema:
${JSON.stringify(input.schema, null, 2)}

Strict JSON requirements:
- Return a single valid JSON object only. Do not include Markdown fences or prose.
- Escape every newline inside string values as \\n.
- Escape every double quote inside string values as \\".
- Do not use trailing commas.
- If a file content field is long, keep it as one JSON string with escaped newlines.`;
}

function structuredRepairPrompt(input: WorkflowAIClientInput, raw: string, error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  return `${input.system}

The previous response was not valid JSON.

JSON parse error:
${message}

Previous response:
${raw.slice(0, 24_000)}

Rewrite it as one valid JSON object matching this JSON Schema:
${JSON.stringify(input.schema, null, 2)}

Strict JSON requirements:
- Return a single valid JSON object only. Do not include Markdown fences or prose.
- Escape every newline inside string values as \\n.
- Escape every double quote inside string values as \\".
- Do not use trailing commas.`;
}

function workspaceCwdFor(input: WorkflowAIChatInput): string | undefined {
  return input.toolPolicy?.approvedRoots?.find(root => root.trim())?.trim();
}

function commandFor(tool: CliModelTool, model: string, prompt: string, cwd?: string): CliCommand {
  switch (tool) {
    case 'claude':
      return {
        executable: process.env['COLLAB_CLAUDE_CLI'] ?? 'claude',
        args: ['-p'],
        stdin: prompt,
        cwd,
      };
    case 'codex':
      return {
        executable: process.env['COLLAB_CODEX_CLI'] ?? 'codex',
        // --json: JSONL 이벤트 스트림 모드 (turn/item 이벤트 수신)
        args: ['exec', '--json', '--model', model, prompt],
        cwd,
      };
    case 'ollama':
      return ollamaCommand(model, prompt, undefined, cwd);
  }
}

function structuredCommandFor(tool: CliModelTool, model: string, prompt: string, cwd?: string): CliCommand {
  if (tool === 'codex') {
    return {
      executable: process.env['COLLAB_CODEX_CLI'] ?? 'codex',
      args: ['exec', '--model', model, prompt],
      cwd,
    };
  }
  return commandFor(tool, model, prompt, cwd);
}

function ollamaThinkLevel(effort?: WorkflowAIReasoningEffort): string {
  return effort ?? 'medium';
}

function ollamaCommand(model: string, prompt: string, input?: WorkflowAIChatInput, cwd?: string): CliCommand {
  const policy = normalizedToolPolicy(input?.toolPolicy);
  const flags = [
    '--nowordwrap',
    `--think=${ollamaThinkLevel(input?.reasoningEffort)}`,
    ...(policy.providerNativeTools === 'allowed' ? ['--experimental'] : []),
    ...(policy.webSearch === 'allowed' ? ['--experimental-websearch'] : []),
  ];

  return {
    executable: process.env['COLLAB_OLLAMA_CLI'] ?? 'ollama',
    args: ['run', ...flags, model, prompt],
    env: {
      TERM: 'dumb',
      NO_COLOR: '1',
      OLLAMA_NOHISTORY: '1',
    },
    cwd,
  };
}

// claude -p --verbose --output-format stream-json: 추론 포함 JSONL 스트림 모드
// --verbose required when combining --print with --output-format=stream-json
function claudeStreamCommand(prompt: string, input: WorkflowAIChatInput): CliCommand {
  const policy = normalizedToolPolicy(input.toolPolicy);
  const providerToolsAllowed = policy.providerNativeTools === 'allowed';
  const shellBlocked = policy.shellCommand === 'disabled';
  const roots = [...new Set(policy.approvedRoots.map(root => root.trim()).filter(Boolean))];
  const cwd = workspaceCwdFor(input);

  // claude CLI의 --disallowedTools 플래그로 실제 Bash 실행을 차단한다.
  // shellCommand: 'disabled' 정책이 trace 상태 표시에만 반영되던 문제를 수정한다.
  const disallowedTools = shellBlocked ? ['--disallowedTools', 'Bash'] : [];

  return {
    executable: process.env['COLLAB_CLAUDE_CLI'] ?? 'claude',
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
    cwd,
  };
}

// Codex --json JSONL 이벤트 → WorkflowAIStreamEvent 번역
// https://github.com/openai/codex/blob/main/docs/cli-json-events.md
type CodexItem = {
  type: string;
  content?: string;
  summary?: string;
  path?: string;
  query?: string;
  tool?: string;
  url?: string;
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
  usage?: { total_tokens?: number };
};

// claude --output-format stream-json JSONL 이벤트 타입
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

function codexItemToTraceEvent(
  item: CodexItem,
  policy = normalizedToolPolicy(undefined),
): WorkflowAIStreamEvent | null {
  switch (item.type) {
    case 'reasoning':
      return item.content
        ? { type: 'reasoning_summary_delta', text: item.content }
        : null;
    case 'plan_update': {
      const ev: WorkflowAITraceEvent = { type: 'step', label: '계획 업데이트', content: item.summary };
      return { type: 'trace_event', event: ev };
    }
    case 'command_execution': {
      const ev: WorkflowAITraceEvent = {
        type: 'terminal',
        command: item.command ?? item.summary ?? item.name ?? 'command',
        cwd: item.cwd,
        status: policy.shellCommand === 'disabled'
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
      const ev: WorkflowAITraceEvent = { type: 'tool', toolName, status: 'success', summary: item.summary };
      return { type: 'trace_event', event: ev };
    }
    case 'file_change': {
      const ev: WorkflowAITraceEvent = { type: 'file', action: 'edited', count: 1, paths: item.path ? [item.path] : undefined };
      return { type: 'trace_event', event: ev };
    }
    case 'web_search': {
      const ev: WorkflowAITraceEvent = { type: 'web', action: 'fetched', url: item.query ?? '', status: 'success' };
      return { type: 'trace_event', event: ev };
    }
    case 'agent_message':
      return item.content ? { type: 'text_delta', text: item.content } : null;
    default:
      return null;
  }
}

function parseJsonFromCliOutput<T>(text: string): T {
  const jsonMatch = text.match(/```json\n?([\s\S]*?)\n?```/) ?? text.match(/(\{[\s\S]*\})/);
  if (!jsonMatch?.[1]) throw new Error('CLI 응답에서 JSON을 추출하지 못했습니다.');
  return JSON.parse(jsonMatch[1]) as T;
}

function textChunks(text: string): string[] {
  return text.match(/[\s\S]{1,180}/g) ?? (text ? [text] : []);
}

function stderrTraceChunks(text: string): string[] {
  return stripTerminalControls(text)
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(Boolean)
    .filter(line => !/warning: no stdin data received/i.test(line))
    .filter(line => !/^pulling manifest\b/i.test(line))
    .filter(line => !/^pulling\b/i.test(line))
    .filter(line => !/^[⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏. ]+$/.test(line))
    .slice(-20);
}

function isOllamaCliError(text: string): boolean {
  return /\b(error|failed|failure|not found|unknown flag|invalid|unauthorized|forbidden|timeout|timed out)\b/i.test(text);
}

function isTerminalNoise(text: string): boolean {
  return stripTerminalControls(text).trim().length === 0;
}

function stripTerminalControls(text: string): string {
  return text
    // ANSI CSI / OSC / single-character terminal control sequences.
    .replace(/\u001b\][^\u0007]*(?:\u0007|\u001b\\)/g, '')
    .replace(/\u001b\[[0-?]*[ -/]*[@-~]/g, '')
    .replace(/\u001b[@-Z\\-_]/g, '')
    // Cursor-control leftovers and braille spinner frames from some CLIs.
    .replace(/\r/g, '\n')
    .replace(/\u0008+/g, '')
    .replace(/[⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏]\s*/g, '')
    .replace(/\n{3,}/g, '\n\n');
}

function splitOllamaThinking(text: string): {
  visible: string;
  thinking: string;
  thinkingStarted: boolean;
  thinkingDone: boolean;
} {
  const clean = stripTerminalControls(text);
  const thinkingTag = splitTaggedOllamaThinking(clean);
  if (thinkingTag.thinkingStarted) return thinkingTag;

  const startMatch = /Thinking\.\.\./i.exec(clean);
  if (!startMatch?.index && startMatch?.index !== 0) {
    return { visible: clean, thinking: '', thinkingStarted: false, thinkingDone: false };
  }
  const start = startMatch.index;
  const thinkingStart = start + startMatch[0].length;
  const endMatch = /\.\.\.done thinking\./i.exec(clean.slice(thinkingStart));
  if (!endMatch) {
    return {
      visible: clean.slice(0, start),
      thinking: clean.slice(thinkingStart),
      thinkingStarted: true,
      thinkingDone: false,
    };
  }
  const end = thinkingStart + endMatch.index;
  return {
    visible: `${clean.slice(0, start)}${clean.slice(end + endMatch[0].length)}`,
    thinking: clean.slice(thinkingStart, end),
    thinkingStarted: true,
    thinkingDone: true,
  };
}

function splitTaggedOllamaThinking(text: string): {
  visible: string;
  thinking: string;
  thinkingStarted: boolean;
  thinkingDone: boolean;
} {
  const openMatch = /<think>/i.exec(text);
  if (!openMatch?.index && openMatch?.index !== 0) {
    return { visible: text, thinking: '', thinkingStarted: false, thinkingDone: false };
  }

  const start = openMatch.index;
  const thinkingStart = start + openMatch[0].length;
  const closeMatch = /<\/think>/i.exec(text.slice(thinkingStart));
  if (!closeMatch) {
    return {
      visible: text.slice(0, start),
      thinking: text.slice(thinkingStart),
      thinkingStarted: true,
      thinkingDone: false,
    };
  }

  const end = thinkingStart + closeMatch.index;
  return {
    visible: `${text.slice(0, start)}${text.slice(end + closeMatch[0].length)}`,
    thinking: text.slice(thinkingStart, end),
    thinkingStarted: true,
    thinkingDone: true,
  };
}

function summarizeUnknown(value: unknown): string {
  if (typeof value === 'string') return value.replace(/\s+/g, ' ').trim().slice(0, 240);
  try {
    return JSON.stringify(value).replace(/\s+/g, ' ').slice(0, 240);
  } catch {
    return String(value).slice(0, 240);
  }
}

export class CliWorkflowAIClient implements WorkflowAIClient {
  constructor(private readonly options: CliWorkflowAIClientOptions) {}

  private async prepareInput(input: WorkflowAIChatInput): Promise<WorkflowAIChatInput> {
    const withAIContext = await withLocalAIContext(input);
    const withToolContext = await withLocalToolContext(
      withAIContext,
      { runner: this.options.runner },
    );
    const withSkillContext = await withLocalSkillContext(
      withToolContext,
      { tool: this.options.tool, requestMessages: input.messages },
    );
    return withToolPolicyInstructions(withSkillContext);
  }

  async generateStructured<T>(input: WorkflowAIClientInput): Promise<T> {
    const result = await this.options.runner.run(
      structuredCommandFor(this.options.tool, input.model ?? this.options.model, structuredPrompt(input)),
    );

    try {
      return parseJsonFromCliOutput<T>(result.stdout);
    } catch (error) {
      const repaired = await this.options.runner.run(
        structuredCommandFor(
          this.options.tool,
          input.model ?? this.options.model,
          structuredRepairPrompt(input, result.stdout, error),
        ),
      );
      return parseJsonFromCliOutput<T>(repaired.stdout);
    }
  }

  async generateText(input: WorkflowAIChatInput): Promise<string> {
    const inputWithContext = await this.prepareInput(input);
    const model = inputWithContext.model ?? this.options.model;
    const prompt = messagesToPrompt(inputWithContext);
    const cwd = workspaceCwdFor(inputWithContext);
    const command = this.options.tool === 'ollama'
      ? ollamaCommand(model, prompt, inputWithContext, cwd)
      : commandFor(this.options.tool, model, prompt, cwd);
    const result = await this.options.runner.run(command);

    const cleanedStdout = stripTerminalControls(result.stdout).trim();
    const text = this.options.tool === 'ollama'
      ? splitOllamaThinking(cleanedStdout).visible.trim()
      : cleanedStdout;
    if (!text) {
      const stderr = stripTerminalControls(result.stderr).trim();
      throw new Error(stderr || 'CLI 응답이 비어 있습니다.');
    }
    return text;
  }

  async *streamText(input: WorkflowAIChatInput): AsyncIterable<WorkflowAIStreamEvent> {
    yield { type: 'started' };
    yield {
      type: 'trace_event',
      event: { type: 'step', label: '로컬 컨텍스트를 준비하는 중' },
    };

    const inputWithContext = await this.prepareInput(input);

    yield {
      type: 'trace_event',
      event: {
        type: 'step',
        label: `${this.options.tool} CLI를 실행하는 중`,
        content: inputWithContext.model ?? this.options.model,
      },
    };

    const model = inputWithContext.model ?? this.options.model;
    const prompt = messagesToPrompt(inputWithContext);
    const cwd = workspaceCwdFor(inputWithContext);
    const command = this.options.tool === 'ollama'
      ? ollamaCommand(model, prompt, inputWithContext, cwd)
      : commandFor(this.options.tool, model, prompt, cwd);

    if (!this.options.runner.stream) {
      const text = await this.generateText(input);
      for (const delta of textChunks(text)) {
        yield { type: 'text_delta', text: delta };
      }
      yield { type: 'completed', text };
      return;
    }

    // Codex: --json JSONL 이벤트 스트림 파싱
    if (this.options.tool === 'codex') {
      yield* this.streamCodexJson(command, normalizedToolPolicy(inputWithContext.toolPolicy));
      return;
    }

    // Claude: --output-format stream-json JSONL 파싱 (추론 포함)
    if (this.options.tool === 'claude') {
      yield* this.streamClaudeJson(claudeStreamCommand(messagesToPrompt(inputWithContext), inputWithContext));
      return;
    }

    // Ollama CLI: stdout 텍스트 스트리밍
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

    for await (const event of this.options.runner.stream(command)) {
      if (event.kind === 'stdout') {
        for (const outputEvent of eventsFromOllamaModelChunk(event.chunk)) yield outputEvent;
        continue;
      }

      const cleanStderr = stripTerminalControls(event.chunk);
      if (isTerminalNoise(cleanStderr)) continue;

      // Ollama CLI may stream model thinking/output through stderr while also
      // emitting terminal spinner frames. Treat non-error stderr as model
      // output so it reaches the reasoning/text channels instead of the trace
      // panel as raw terminal noise.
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
      throw new Error(stripTerminalControls(stderrAccumulated).trim() || 'CLI 응답이 비어 있습니다.');
    }
    yield { type: 'completed', text };
  }

  private async *streamClaudeJson(command: CliCommand): AsyncIterable<WorkflowAIStreamEvent> {
    let lineBuffer = '';
    let finalText = '';
    let prevText = '';
    let prevThinking = '';
    let stderrAccumulated = '';
    const toolNamesById = new Map<string, string>();

    for await (const chunk of this.options.runner.stream!(command)) {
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

  private async *streamCodexJson(command: CliCommand, policy = normalizedToolPolicy(undefined)): AsyncIterable<WorkflowAIStreamEvent> {
    let lineBuffer = '';
    let finalText = '';

    for await (const chunk of this.options.runner.stream!(command)) {
      if (chunk.kind !== 'stdout') continue;
      lineBuffer += chunk.chunk;

      const lines = lineBuffer.split('\n');
      lineBuffer = lines.pop() ?? '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;

        let parsed: CodexEvent;
        try { parsed = JSON.parse(trimmed) as CodexEvent; }
        catch { continue; }

        if (parsed.type === 'item' && parsed.item) {
          const event = codexItemToTraceEvent(parsed.item, policy);
          if (event) {
            if (event.type === 'text_delta') finalText += event.text ?? '';
            yield event;
          }
        } else if (parsed.type === 'turn_completed') {
          break;
        }
      }
    }

    yield { type: 'completed', text: finalText };
  }
}
