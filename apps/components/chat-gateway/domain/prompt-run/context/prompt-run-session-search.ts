import type {
  PromptRunSessionRecallHit,
  PromptRunSessionRecallKind,
  PromptRunSessionSearchResults,
} from './prompt-run-session-recall.js';

export interface PromptRunSessionSearchInput {
  readonly queryId: string;
  readonly query?: string;
}

export interface PromptRunSessionRecallSearchRequest {
  readonly sessionId: string;
  readonly query: string;
  readonly kinds: readonly PromptRunSessionRecallKind[];
  readonly limit: number;
}

export class PromptRunSessionSearch {
  private readonly normalizedQuery: string | undefined;

  private constructor(private readonly input: PromptRunSessionSearchInput) {
    const query = input.query?.trim();
    this.normalizedQuery = query ? query : undefined;
  }

  static from(input: PromptRunSessionSearchInput): PromptRunSessionSearch {
    return new PromptRunSessionSearch(input);
  }

  recallRequest(sessionId: string): PromptRunSessionRecallSearchRequest | undefined {
    if (!this.normalizedQuery) return undefined;
    return {
      sessionId,
      query: this.normalizedQuery,
      kinds: ['message', 'run_output'],
      limit: 8,
    };
  }

  results(hits: readonly PromptRunSessionRecallHit[]): PromptRunSessionSearchResults {
    return {
      queryId: this.input.queryId,
      hits,
    };
  }

  emptyResults(): PromptRunSessionSearchResults {
    return this.results([]);
  }
}
