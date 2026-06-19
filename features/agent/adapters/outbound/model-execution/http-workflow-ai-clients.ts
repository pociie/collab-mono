import type {
  WorkflowAIChatInput,
  WorkflowAIClient,
  WorkflowAIClientInput,
  WorkflowAIReasoningEffort,
  WorkflowAIStreamEvent,
} from '../../../application/ports/outbound/workflow-ai-client.js';
import { NodeCliCommandRunner } from './cli-command-runner.js';
import { withLocalAIContext } from './local-ai-context.js';
import { withLocalToolContext } from './local-tool-context.js';
import { withToolPolicyInstructions } from './tool-policy-prompt.js';

const THINKING_BUDGET_TOKENS: Record<WorkflowAIReasoningEffort, number> = {
  low: 1024,
  medium: 4096,
  high: 10000,
};

// 모델 제공자 API가 응답 없이 멈췄을 때 호출이 영원히 매달리지 않도록 거는 상한.
// 호출 측(chat 등)의 전체 타임아웃보다 짧게 잡아야 의미 있는 에러가 먼저 도착한다.
const HTTP_REQUEST_TIMEOUT_MS = 40_000;
const localToolRunner = new NodeCliCommandRunner({ timeoutMs: 15_000, maxBuffer: 1024 * 1024 });

function withTimeout(): RequestInit {
  return { signal: AbortSignal.timeout(HTTP_REQUEST_TIMEOUT_MS) };
}

async function httpErrorMessage(provider: string, res: Response): Promise<string> {
  let body = '';
  try { body = await res.text(); } catch { /* ignore */ }
  const hint = (() => {
    try { return (JSON.parse(body) as { error?: { message?: string } }).error?.message ?? ''; }
    catch { return body.slice(0, 200); }
  })();

  if (res.status === 401) return `${provider} API 키가 유효하지 않습니다.${hint ? ` (${hint})` : ''}`;
  if (res.status === 403) return `${provider} API 접근이 거부되었습니다.${hint ? ` (${hint})` : ''}`;
  if (res.status === 429) return `${provider} API 요청 한도를 초과했습니다. 잠시 후 다시 시도해 주세요.`;
  if (res.status === 503 || res.status === 529) return `${provider} 서비스가 일시적으로 이용 불가합니다. 잠시 후 다시 시도해 주세요.`;
  if (res.status >= 500) return `${provider} 서버에 일시적인 문제가 발생했습니다. (${res.status})`;
  return `${provider} API 오류: ${res.status}${hint ? ` — ${hint}` : ''}`;
}

function connectionErrorMessage(provider: string, err: unknown): Error {
  const msg = err instanceof Error ? err.message : String(err);
  if (/fetch failed|ECONNREFUSED|ENOTFOUND/i.test(msg)) {
    if (provider === 'Ollama') {
      return new Error('Ollama 서버에 연결할 수 없습니다. `ollama serve`가 실행 중인지 확인해 주세요.');
    }
    return new Error(`${provider} 서버에 연결할 수 없습니다. 네트워크 상태를 확인해 주세요.`);
  }
  if (/abort|timeout/i.test(msg)) {
    return new Error(`${provider} 응답 시간이 초과되었습니다. 모델이나 네트워크 상태를 확인해 주세요.`);
  }
  return new Error(msg);
}

function isOpenAIReasoningModel(model: string): boolean {
  return /^o\d/.test(model);
}

function jsonFromText(text: string): unknown {
  const jsonMatch = text.match(/```json\n?([\s\S]*?)\n?```/) ?? text.match(/(\{[\s\S]*\})/);
  if (!jsonMatch?.[1]) throw new Error('응답에서 JSON을 추출하지 못했습니다.');
  return JSON.parse(jsonMatch[1]);
}

export class AnthropicHttpWorkflowAIClient implements WorkflowAIClient {
  constructor(
    private readonly apiKey: string,
    private readonly baseUrl = 'https://api.anthropic.com/v1',
    private readonly defaultModel = 'claude-haiku-4-5-20251001',
  ) {}

  async generateStructured<T>(input: WorkflowAIClientInput): Promise<T> {
    let res: Response;
    try {
      res = await fetch(`${this.baseUrl}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': this.apiKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: input.model ?? this.defaultModel,
          max_tokens: 1024,
          system: input.system,
          messages: [{ role: 'user', content: input.user }],
        }),
        ...withTimeout(),
      });
    } catch (err) { throw connectionErrorMessage('Anthropic', err); }

    if (!res.ok) throw new Error(await httpErrorMessage('Anthropic', res));

    const data = await res.json() as { content: { type: string; text: string }[] };
    const text = data.content.find(content => content.type === 'text')?.text ?? '{}';
    return jsonFromText(text) as T;
  }

  async generateText(input: WorkflowAIChatInput): Promise<string> {
    const inputWithContext = withToolPolicyInstructions(
      await withLocalToolContext(await withLocalAIContext(input), { runner: localToolRunner }),
    );
    const budgetTokens = inputWithContext.reasoningEffort
      ? THINKING_BUDGET_TOKENS[inputWithContext.reasoningEffort]
      : undefined;

    let res: Response;
    try {
      res = await fetch(`${this.baseUrl}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': this.apiKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: inputWithContext.model ?? this.defaultModel,
          max_tokens: budgetTokens ? budgetTokens + 2048 : 2048,
          system: inputWithContext.system,
          messages: inputWithContext.messages.map(message => ({ role: message.role, content: message.content })),
          ...(budgetTokens ? { thinking: { type: 'enabled', budget_tokens: budgetTokens } } : {}),
        }),
        ...withTimeout(),
      });
    } catch (err) { throw connectionErrorMessage('Anthropic', err); }

    if (!res.ok) throw new Error(await httpErrorMessage('Anthropic', res));

    const data = await res.json() as { content: { type: string; text?: string }[] };
    const text = data.content.find(content => content.type === 'text')?.text;
    if (!text) throw new Error('Anthropic: text 블록이 응답에 없습니다.');
    return text;
  }

  async *streamText(input: WorkflowAIChatInput): AsyncIterable<WorkflowAIStreamEvent> {
    yield { type: 'started' };

    const inputWithContext = withToolPolicyInstructions(
      await withLocalToolContext(await withLocalAIContext(input), { runner: localToolRunner }),
    );
    const budgetTokens = inputWithContext.reasoningEffort
      ? THINKING_BUDGET_TOKENS[inputWithContext.reasoningEffort]
      : undefined;

    let res: Response;
    try {
      res = await fetch(`${this.baseUrl}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': this.apiKey,
          'anthropic-version': '2023-06-01',
          'anthropic-beta': 'interleaved-thinking-2025-05-14',
        },
        body: JSON.stringify({
          model: inputWithContext.model ?? this.defaultModel,
          max_tokens: budgetTokens ? budgetTokens + 4096 : 4096,
          system: inputWithContext.system,
          messages: inputWithContext.messages.map(m => ({ role: m.role, content: m.content })),
          stream: true,
          ...(budgetTokens ? { thinking: { type: 'enabled', budget_tokens: budgetTokens } } : {}),
        }),
        signal: AbortSignal.timeout(HTTP_REQUEST_TIMEOUT_MS * 3),
      });
    } catch (err) { throw connectionErrorMessage('Anthropic', err); }

    if (!res.ok) throw new Error(await httpErrorMessage('Anthropic', res));
    if (!res.body) throw new Error('Anthropic: 스트림 응답 body가 없습니다.');

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let fullText = '';

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          const raw = line.slice(6).trim();
          if (raw === '[DONE]') continue;

          let parsed: Record<string, unknown>;
          try { parsed = JSON.parse(raw) as Record<string, unknown>; }
          catch { continue; }

          const eventType = parsed['type'] as string | undefined;

          if (eventType === 'content_block_delta') {
            const delta = parsed['delta'] as Record<string, unknown> | undefined;
            if (delta?.['type'] === 'thinking_delta') {
              const thinking = delta['thinking'] as string;
              if (thinking) yield { type: 'reasoning_summary_delta', text: thinking };
            } else if (delta?.['type'] === 'text_delta') {
              const text = delta['text'] as string;
              if (text) {
                fullText += text;
                yield { type: 'text_delta', text };
              }
            }
          } else if (eventType === 'message_stop') {
            break;
          }
        }
      }
    } finally {
      reader.releaseLock();
    }

    yield { type: 'completed', text: fullText };
  }
}

export class OpenAIHttpWorkflowAIClient implements WorkflowAIClient {
  constructor(
    private readonly apiKey: string,
    private readonly baseUrl = 'https://api.openai.com/v1',
    private readonly defaultModel = 'gpt-4o',
    private readonly organization?: string,
  ) {}

  private authHeaders(): Record<string, string> {
    return {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${this.apiKey}`,
      ...(this.organization ? { 'OpenAI-Organization': this.organization } : {}),
    };
  }

  async generateStructured<T>(input: WorkflowAIClientInput): Promise<T> {
    let res: Response;
    try {
      res = await fetch(`${this.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: this.authHeaders(),
        body: JSON.stringify({
          model: input.model ?? this.defaultModel,
          messages: [
            { role: 'system', content: input.system },
            { role: 'user', content: input.user },
          ],
          response_format: { type: 'json_object' },
        }),
        ...withTimeout(),
      });
    } catch (err) { throw connectionErrorMessage('OpenAI', err); }

    if (!res.ok) throw new Error(await httpErrorMessage('OpenAI', res));

    const data = await res.json() as { choices: Array<{ message: { content: string | null } }> };
    const content = data.choices[0]?.message?.content;
    if (!content) throw new Error('OpenAI: 응답 content가 없습니다.');
    return JSON.parse(content) as T;
  }

  async generateText(input: WorkflowAIChatInput): Promise<string> {
    const inputWithContext = withToolPolicyInstructions(
      await withLocalToolContext(await withLocalAIContext(input), { runner: localToolRunner }),
    );
    const model = inputWithContext.model ?? this.defaultModel;

    let res: Response;
    try {
      res = await fetch(`${this.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: this.authHeaders(),
        body: JSON.stringify({
          model,
          messages: [
            ...(inputWithContext.system ? [{ role: 'system', content: inputWithContext.system }] : []),
            ...inputWithContext.messages.map(message => ({ role: message.role, content: message.content })),
          ],
          ...(inputWithContext.reasoningEffort && isOpenAIReasoningModel(model)
            ? { reasoning_effort: inputWithContext.reasoningEffort }
            : {}),
        }),
        ...withTimeout(),
      });
    } catch (err) { throw connectionErrorMessage('OpenAI', err); }

    if (!res.ok) throw new Error(await httpErrorMessage('OpenAI', res));

    const data = await res.json() as { choices: Array<{ message: { content: string | null } }> };
    const content = data.choices[0]?.message?.content;
    if (!content) throw new Error('OpenAI: 응답 content가 없습니다.');
    return content;
  }

  async *streamText(input: WorkflowAIChatInput): AsyncIterable<WorkflowAIStreamEvent> {
    yield { type: 'started' };

    const inputWithContext = withToolPolicyInstructions(
      await withLocalToolContext(await withLocalAIContext(input), { runner: localToolRunner }),
    );
    const model = inputWithContext.model ?? this.defaultModel;

    let res: Response;
    try {
      res = await fetch(`${this.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: this.authHeaders(),
        body: JSON.stringify({
          model,
          messages: [
            ...(inputWithContext.system ? [{ role: 'system', content: inputWithContext.system }] : []),
            ...inputWithContext.messages.map(m => ({ role: m.role, content: m.content })),
          ],
          stream: true,
          ...(inputWithContext.reasoningEffort && isOpenAIReasoningModel(model)
            ? { reasoning_effort: inputWithContext.reasoningEffort }
            : {}),
        }),
        signal: AbortSignal.timeout(HTTP_REQUEST_TIMEOUT_MS * 3),
      });
    } catch (err) { throw connectionErrorMessage('OpenAI', err); }

    if (!res.ok) throw new Error(await httpErrorMessage('OpenAI', res));
    if (!res.body) throw new Error('OpenAI: 스트림 응답 body가 없습니다.');

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let fullText = '';

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          const raw = line.slice(6).trim();
          if (raw === '[DONE]') continue;

          let parsed: Record<string, unknown>;
          try { parsed = JSON.parse(raw) as Record<string, unknown>; }
          catch { continue; }

          const choices = parsed['choices'] as Array<Record<string, unknown>> | undefined;
          const delta = choices?.[0]?.['delta'] as Record<string, unknown> | undefined;
          if (delta?.['content']) {
            const text = delta['content'] as string;
            fullText += text;
            yield { type: 'text_delta', text };
          }
        }
      }
    } finally {
      reader.releaseLock();
    }

    yield { type: 'completed', text: fullText };
  }
}

export class OllamaHttpWorkflowAIClient implements WorkflowAIClient {
  constructor(
    private readonly baseUrl = 'http://localhost:11434/v1',
    private readonly defaultModel = 'llama3.2',
    private readonly apiKey = 'ollama',
  ) {}

  private authHeaders(): Record<string, string> {
    return {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${this.apiKey}`,
    };
  }

  async generateStructured<T>(input: WorkflowAIClientInput): Promise<T> {
    const systemWithSchema = `${input.system}

반드시 다음 JSON 스키마를 따르는 JSON 객체만 반환하세요. 추가 텍스트 없이 JSON만 출력합니다.
스키마: ${JSON.stringify(input.schema, null, 2)}`;

    let res: Response;
    try {
      res = await fetch(`${this.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: this.authHeaders(),
        body: JSON.stringify({
          model: input.model ?? this.defaultModel,
          messages: [
            { role: 'system', content: systemWithSchema },
            { role: 'user', content: input.user },
          ],
          stream: false,
          format: 'json',
        }),
        ...withTimeout(),
      });
    } catch (err) { throw connectionErrorMessage('Ollama', err); }

    if (!res.ok) throw new Error(await httpErrorMessage('Ollama', res));

    const data = await res.json() as { choices: Array<{ message: { content: string } }> };
    const content = data.choices[0]?.message?.content;
    if (!content) throw new Error('Ollama: 응답 content가 없습니다.');
    return JSON.parse(content) as T;
  }

  async generateText(input: WorkflowAIChatInput): Promise<string> {
    const inputWithContext = withToolPolicyInstructions(
      await withLocalToolContext(await withLocalAIContext(input), { runner: localToolRunner }),
    );
    const reasoningHint = inputWithContext.reasoningEffort
      ? `Reasoning effort: ${inputWithContext.reasoningEffort}`
      : undefined;

    let res: Response;
    try {
      res = await fetch(`${this.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: this.authHeaders(),
        body: JSON.stringify({
          model: inputWithContext.model ?? this.defaultModel,
          messages: [
            ...(inputWithContext.system ? [{ role: 'system', content: inputWithContext.system }] : []),
            ...(reasoningHint ? [{ role: 'system', content: reasoningHint }] : []),
            ...inputWithContext.messages.map(message => ({ role: message.role, content: message.content })),
          ],
          stream: false,
        }),
        ...withTimeout(),
      });
    } catch (err) { throw connectionErrorMessage('Ollama', err); }

    if (!res.ok) throw new Error(await httpErrorMessage('Ollama', res));

    const data = await res.json() as { choices: Array<{ message: { content: string } }> };
    const content = data.choices[0]?.message?.content;
    if (!content) throw new Error('Ollama: 응답 content가 없습니다.');
    return content;
  }

  async *streamText(input: WorkflowAIChatInput): AsyncIterable<WorkflowAIStreamEvent> {
    yield { type: 'started' };

    const inputWithContext = withToolPolicyInstructions(
      await withLocalToolContext(await withLocalAIContext(input), { runner: localToolRunner }),
    );
    const reasoningHint = inputWithContext.reasoningEffort
      ? `Reasoning effort: ${inputWithContext.reasoningEffort}`
      : undefined;

    let res: Response;
    try {
      res = await fetch(`${this.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: this.authHeaders(),
        body: JSON.stringify({
          model: inputWithContext.model ?? this.defaultModel,
          messages: [
            ...(inputWithContext.system ? [{ role: 'system', content: inputWithContext.system }] : []),
            ...(reasoningHint ? [{ role: 'system', content: reasoningHint }] : []),
            ...inputWithContext.messages.map(m => ({ role: m.role, content: m.content })),
          ],
          stream: true,
        }),
        signal: AbortSignal.timeout(HTTP_REQUEST_TIMEOUT_MS * 3),
      });
    } catch (err) { throw connectionErrorMessage('Ollama', err); }

    if (!res.ok) throw new Error(await httpErrorMessage('Ollama', res));
    if (!res.body) throw new Error('Ollama: 스트림 응답 body가 없습니다.');

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let fullText = '';

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          const raw = line.slice(6).trim();
          if (raw === '[DONE]') continue;

          let parsed: Record<string, unknown>;
          try { parsed = JSON.parse(raw) as Record<string, unknown>; }
          catch { continue; }

          const choices = parsed['choices'] as Array<Record<string, unknown>> | undefined;
          const delta = choices?.[0]?.['delta'] as Record<string, unknown> | undefined;
          if (delta?.['content']) {
            const text = delta['content'] as string;
            fullText += text;
            yield { type: 'text_delta', text };
          }
        }
      }
    } finally {
      reader.releaseLock();
    }

    yield { type: 'completed', text: fullText };
  }
}
