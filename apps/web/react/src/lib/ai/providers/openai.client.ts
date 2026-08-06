import type {
  WorkflowAIChatInput,
  WorkflowAIClient,
  WorkflowAIClientInput,
} from '../workflow-ai-client';

// o-series reasoning models (o3, o4-mini, ...) accept `reasoning_effort`; others reject/ignore it.
function isReasoningModel(model: string): boolean {
  return /^o\d/.test(model);
}

export class OpenAIWorkflowAIClient implements WorkflowAIClient {
  constructor(
    private readonly apiKey: string,
    private readonly baseUrl = 'https://api.openai.com/v1',
    private readonly defaultModel = 'gpt-4o',
  ) {}

  async generateStructured<T>(input: WorkflowAIClientInput): Promise<T> {
    const model = input.model ?? this.defaultModel;

    const res = await fetch(`${this.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: input.system },
          { role: 'user', content: input.user },
        ],
        tools: [
          {
            type: 'function',
            function: {
              name: 'workflow_plan',
              description: '워크플로 계획을 JSON 형식으로 반환합니다.',
              parameters: input.schema,
            },
          },
        ],
        tool_choice: { type: 'function', function: { name: 'workflow_plan' } },
      }),
    });

    if (!res.ok) {
      const text = await res.text();
      throw new Error(`OpenAI API error ${res.status}: ${text}`);
    }

    const data = (await res.json()) as {
      choices: Array<{ message: { tool_calls?: Array<{ function: { arguments: string } }> } }>;
    };
    const toolCall = data.choices[0]?.message?.tool_calls?.[0];
    if (!toolCall) throw new Error('OpenAI: tool_call이 응답에 없습니다.');
    return JSON.parse(toolCall.function.arguments) as T;
  }

  async generateText(input: WorkflowAIChatInput): Promise<string> {
    const model = input.model ?? this.defaultModel;

    const res = await fetch(`${this.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          ...(input.system ? [{ role: 'system', content: input.system }] : []),
          ...input.messages.map(m => ({ role: m.role, content: m.content })),
        ],
        ...(input.reasoningEffort && isReasoningModel(model)
          ? { reasoning_effort: input.reasoningEffort }
          : {}),
      }),
    });

    if (!res.ok) {
      const text = await res.text();
      throw new Error(`OpenAI API error ${res.status}: ${text}`);
    }

    const data = (await res.json()) as { choices: Array<{ message: { content: string | null } }> };
    const content = data.choices[0]?.message?.content;
    if (!content) throw new Error('OpenAI: 응답 content가 없습니다.');
    return content;
  }
}
