import type {
  WorkflowAIChatInput,
  WorkflowAIClient,
  WorkflowAIClientInput,
  WorkflowAIStreamEvent,
} from '../../../application/ports/outbound/workflow-ai-client.js';
import {
  resolveRuntimeFilesystemSandboxPolicy,
  RuntimeFilesystemSandboxPolicyResolver,
  runtimeFilesystemSandboxInstructions,
} from '../../../application/runtime-filesystem-sandbox.js';
import type {
  RuntimeFilesystemSandboxPolicy,
} from '../../../application/runtime-filesystem-sandbox.js';
import { withLocalAIContext } from './local-ai-context.js';
import { withLocalSkillContext } from './local-skill-context.js';
import { withLocalToolContext } from './local-tool-context.js';
import type { CliCommandRunner } from './cli-command-runner.js';
import {
  createCliModelAdapter,
  type CliModelAdapter,
  type CliModelTool,
} from './cli/create-cli-model-adapter.js';
import {
  textChunks,
} from './cli/cli-output-codec.js';
import { withToolPolicyInstructions } from './tool-policy-prompt.js';

export type { CliModelTool };

export interface CliWorkflowAIClientOptions {
  readonly tool: CliModelTool;
  readonly model: string;
  readonly runner: CliCommandRunner;
  readonly adapter?: CliModelAdapter;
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
  const sandbox = runtimeFilesystemSandboxInstructions(input.runtimeSandbox);
  return `${input.system}${sandbox ? `\n\n${sandbox}` : ''}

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

function sandboxFor(input: WorkflowAIChatInput | WorkflowAIClientInput): RuntimeFilesystemSandboxPolicy {
  return input.runtimeSandbox ?? resolveRuntimeFilesystemSandboxPolicy({
    workspaceRoot: 'toolPolicy' in input ? input.toolPolicy?.approvedRoots?.[0] : undefined,
    toolPolicy: 'toolPolicy' in input ? input.toolPolicy : undefined,
    surface: 'workflow_ai_client',
  }, new RuntimeFilesystemSandboxPolicyResolver());
}

export class CliWorkflowAIClient implements WorkflowAIClient {
  private readonly adapter: CliModelAdapter;

  constructor(private readonly options: CliWorkflowAIClientOptions) {
    this.adapter = options.adapter ?? createCliModelAdapter(options.tool);
  }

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
    const model = input.model ?? this.options.model;
    const sandbox = sandboxFor(input);
    const prompt = structuredPrompt(input);
    const result = await this.options.runner.run(
      this.adapter.commandForStructured({
        model,
        prompt,
        request: input,
        sandbox,
      }),
    );

    try {
      return this.adapter.decodeStructuredResult<T>(result);
    } catch (error) {
      const repairPrompt = structuredRepairPrompt(input, result.stdout, error);
      const repaired = await this.options.runner.run(
        this.adapter.commandForStructuredRepair({
          model,
          prompt: repairPrompt,
          request: input,
          sandbox,
        }),
      );
      return this.adapter.decodeStructuredResult<T>(repaired);
    }
  }

  async generateText(input: WorkflowAIChatInput): Promise<string> {
    const inputWithContext = await this.prepareInput(input);
    const model = inputWithContext.model ?? this.options.model;
    const prompt = messagesToPrompt(inputWithContext);
    const sandbox = sandboxFor(inputWithContext);
    const result = await this.options.runner.run(
      this.adapter.commandForText({
        model,
        prompt,
        chatInput: inputWithContext,
        sandbox,
      }),
    );
    const text = this.adapter.decodeTextResult(result);
    if (!text) {
      throw new Error(result.stderr || 'CLI 응답이 비어 있습니다.');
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
    const model = inputWithContext.model ?? this.options.model;
    const prompt = messagesToPrompt(inputWithContext);
    const sandbox = sandboxFor(inputWithContext);

    yield {
      type: 'trace_event',
      event: {
        type: 'step',
        label: `${this.adapter.tool} CLI를 실행하는 중`,
        content: model,
      },
    };

    if (!this.options.runner.stream || !this.adapter.streamText) {
      const text = await this.generateText(input);
      for (const delta of textChunks(text)) {
        yield { type: 'text_delta', text: delta };
      }
      yield { type: 'completed', text };
      return;
    }

    yield* this.adapter.streamText({
      model,
      prompt,
      chatInput: inputWithContext,
      sandbox,
      runner: this.options.runner,
    });
  }
}
