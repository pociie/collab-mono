import type {
  RoutingKnowledgeRetriever,
} from '../../../application/ports/outbound/routing/routing-knowledge-retriever.js';
import type {
  PromptRunRoutingKnowledgeSearchContext,
  PromptRunRoutingKnowledgeSearchMode,
} from '../../../domain/prompt-run/index.js';
import {
  LightRagRoutingKnowledgeResponse,
} from './lightrag-routing-knowledge-response.js';
import {
  LightRagRoutingKnowledgeQuery,
} from './lightrag-routing-knowledge-query.js';

const DEFAULT_BASE_URL = 'http://127.0.0.1:9621';
const DEFAULT_MODE: PromptRunRoutingKnowledgeSearchMode = 'mix';
const DEFAULT_LIMIT = 5;

export function createLightRagRoutingKnowledgeRetriever(input: {
  baseUrl?: string;
  apiKey?: string;
  mode?: PromptRunRoutingKnowledgeSearchMode;
  maxDocuments?: number;
  ollamaModel?: string;
} = {}): RoutingKnowledgeRetriever {
  return new LightRagRoutingKnowledgeRetriever({
    baseUrl: input.baseUrl ?? DEFAULT_BASE_URL,
    apiKey: input.apiKey,
    mode: input.mode ?? DEFAULT_MODE,
    maxDocuments: input.maxDocuments ?? DEFAULT_LIMIT,
    ollamaModel: input.ollamaModel ?? 'lightrag:latest',
  });
}

export class LightRagRoutingKnowledgeRetriever implements RoutingKnowledgeRetriever {
  constructor(private readonly config: {
    readonly baseUrl: string;
    readonly apiKey?: string;
    readonly mode: PromptRunRoutingKnowledgeSearchMode;
    readonly maxDocuments: number;
    readonly ollamaModel: string;
  }) {}

  async retrieve(input: {
    content: string;
    workspacePath?: string;
    contextRefKinds: readonly string[];
    maxDocuments?: number;
    mode?: PromptRunRoutingKnowledgeSearchMode;
  }): Promise<PromptRunRoutingKnowledgeSearchContext> {
    const mode = input.mode ?? this.config.mode;
    const query = LightRagRoutingKnowledgeQuery.from({
      content: input.content,
      workspacePath: input.workspacePath,
      contextRefKinds: input.contextRefKinds,
    }).text();

    const queryResult = await this.queryLightRag(query, mode);
    if (!queryResult.ok) {
      return {
        provider: 'lightrag',
        mode,
        query,
        documentCount: 0,
        documents: [],
        policyHints: [],
        similarScenarios: [],
        knownFailures: [],
      };
    }

    const response = LightRagRoutingKnowledgeResponse.from(queryResult.value);
    const documents = response.documents(input.maxDocuments ?? this.config.maxDocuments);
    return {
      provider: 'lightrag',
      mode,
      query,
      documentCount: documents.length,
      documents,
      policyHints: response.policyHints(documents),
      similarScenarios: response.similarScenarios(documents),
      knownFailures: response.knownFailures(documents),
    };
  }

  private async queryLightRag(
    query: string,
    mode: PromptRunRoutingKnowledgeSearchMode,
  ): Promise<{ ok: true; value: unknown } | { ok: false; error: string }> {
    const direct = await this.tryPostJson('/query', {
      query,
      mode,
      only_need_context: true,
      response_type: 'Multiple Paragraphs',
    });
    if (direct.ok) return direct;

    return this.tryPostJson('/api/generate', {
      model: this.config.ollamaModel,
      prompt: `/${mode}context ${query}`,
      stream: false,
    });
  }

  private async tryPostJson(
    path: string,
    body: unknown,
  ): Promise<{ ok: true; value: unknown } | { ok: false; error: string }> {
    try {
      const response = await fetch(`${trimSlash(this.config.baseUrl)}${path}`, {
        method: 'POST',
        headers: {
          ...authHeaders(this.config.apiKey),
          accept: 'application/json',
          'content-type': 'application/json',
        },
        body: JSON.stringify(body),
      });
      const text = await response.text();
      if (!response.ok) return { ok: false, error: `${response.status} ${text}` };
      return { ok: true, value: parseMaybeJson(text) };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : String(err) };
    }
  }
}

function authHeaders(apiKey: string | undefined): Record<string, string> {
  return apiKey ? { 'X-API-Key': apiKey } : {};
}

function parseMaybeJson(text: string): unknown {
  if (!text.trim()) return {};
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

function trimSlash(value: string): string {
  return value.replace(/\/+$/, '');
}
