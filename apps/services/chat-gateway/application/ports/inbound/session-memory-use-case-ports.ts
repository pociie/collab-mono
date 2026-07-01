import type {
  ChatPromptClientPort,
} from '../client/chat-client-port.js';
import type {
  PromptRunSessionSearchResults,
} from '../../../domain/prompt-run/index.js';

export const SEARCH_SESSION_MEMORY = Symbol('SEARCH_SESSION_MEMORY');

export interface SessionMemorySearchQuery {
  readonly queryId: string;
  readonly query?: string;
  readonly workspacePath?: string;
}

export interface SearchSessionMemory {
  search(input: SessionMemorySearchQuery): Promise<PromptRunSessionSearchResults>;
  publishResults(
    client: ChatPromptClientPort,
    input: SessionMemorySearchQuery,
  ): Promise<void>;
}
