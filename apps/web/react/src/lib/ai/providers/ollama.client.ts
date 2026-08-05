import type {
  WorkflowAIChatInput,
  WorkflowAIClient,
  WorkflowAIClientInput,
} from '../workflow-ai-client';

export class OllamaWorkflowAIClient implements WorkflowAIClient {
  constructor(
    private readonly baseUrl = 'http://localhost:11434/v1',
    private readonly defaultModel = 'llama3.2',
  ) {}

  async generateStructured<T>(input: WorkflowAIClientInput): Promise<T> {
    const model = input.model ?? this.defaultModel;

    const systemWithSchema = `${input.system}

반드시 다음 JSON 스키마를 따르는 JSON 객체만 반환하세요. 추가 텍스트 없이 JSON만 출력합니다.
스키마: ${JSON.stringify(input.schema, null, 2)}`;

    const res = await fetch(`${this.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: systemWithSchema },
          { role: 'user', content: input.user },
        ],
        stream: false,
        format: 'json',
      }),
    });

    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Ollama API error ${res.status}: ${text}`);
    }

    const data = (await res.json()) as {
      choices: Array<{ message: { content: string } }>;
    };
    const content = data.choices[0]?.message?.content;
    if (!content) throw new Error('Ollama: 응답 content가 없습니다.');
    return JSON.parse(content) as T;
  }

  async generateText(input: WorkflowAIChatInput): Promise<string> {
    const model = input.model ?? this.defaultModel;

    const res = await fetch(`${this.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        messages: [
          ...(input.system ? [{ role: 'system', content: input.system }] : []),
          ...input.messages.map(m => ({ role: m.role, content: m.content })),
        ],
        stream: false,
      }),
    });

    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Ollama API error ${res.status}: ${text}`);
    }

    const data = (await res.json()) as { choices: Array<{ message: { content: string } }> };
    const content = data.choices[0]?.message?.content;
    if (!content) throw new Error('Ollama: 응답 content가 없습니다.');
    return content;
  }
}
