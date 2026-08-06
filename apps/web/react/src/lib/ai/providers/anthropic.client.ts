import type {
  WorkflowAIChatInput,
  WorkflowAIClient,
  WorkflowAIClientInput,
  WorkflowAIReasoningEffort,
} from '../workflow-ai-client';

// Extended-thinking token budgets per effort level (Claude 4.x thinking-capable models only).
const THINKING_BUDGET_TOKENS: Record<WorkflowAIReasoningEffort, number> = {
  low: 1024,
  medium: 4096,
  high: 10000,
};

export class AnthropicWorkflowAIClient implements WorkflowAIClient {
  constructor(
    private readonly apiKey: string,
    private readonly baseUrl = 'https://api.anthropic.com/v1',
    private readonly defaultModel = 'claude-sonnet-4-6',
    /** When true, sends `Authorization: Bearer` instead of `x-api-key` (OAuth tokens). */
    private readonly useBearer = false,
  ) {}

  async generateStructured<T>(input: WorkflowAIClientInput): Promise<T> {
    const model = input.model ?? this.defaultModel;

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'anthropic-version': '2023-06-01',
    };
    if (this.useBearer) {
      headers['Authorization'] = `Bearer ${this.apiKey}`;
    } else {
      headers['x-api-key'] = this.apiKey;
    }

    const res = await fetch(`${this.baseUrl}/messages`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model,
        max_tokens: 4096,
        system: input.system,
        messages: [{ role: 'user', content: input.user }],
        tools: [
          {
            name: 'workflow_plan',
            description: '워크플로 계획을 JSON 형식으로 반환합니다.',
            input_schema: input.schema,
          },
        ],
        tool_choice: { type: 'tool', name: 'workflow_plan' },
      }),
    });

    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Anthropic API error ${res.status}: ${text}`);
    }

    const data = (await res.json()) as { content: Array<{ type: string; input: unknown }> };
    const toolUse = data.content.find(b => b.type === 'tool_use');
    if (!toolUse) throw new Error('Anthropic: tool_use 블록이 응답에 없습니다.');
    return toolUse.input as T;
  }

  async generateText(input: WorkflowAIChatInput): Promise<string> {
    const model = input.model ?? this.defaultModel;

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'anthropic-version': '2023-06-01',
    };
    if (this.useBearer) {
      headers['Authorization'] = `Bearer ${this.apiKey}`;
    } else {
      headers['x-api-key'] = this.apiKey;
    }

    const budgetTokens = input.reasoningEffort
      ? THINKING_BUDGET_TOKENS[input.reasoningEffort]
      : undefined;

    const res = await fetch(`${this.baseUrl}/messages`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model,
        max_tokens: budgetTokens ? budgetTokens + 2048 : 2048,
        system: input.system,
        messages: input.messages.map(m => ({ role: m.role, content: m.content })),
        ...(budgetTokens ? { thinking: { type: 'enabled', budget_tokens: budgetTokens } } : {}),
      }),
    });

    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Anthropic API error ${res.status}: ${text}`);
    }

    const data = (await res.json()) as { content: Array<{ type: string; text?: string }> };
    const text = data.content.find(b => b.type === 'text')?.text;
    if (!text) throw new Error('Anthropic: text 블록이 응답에 없습니다.');
    return text;
  }
}
