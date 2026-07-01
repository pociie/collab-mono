import type {
  ChatPromptClientPort,
} from '../../../ports/client/chat-client-port.js';
import type {
  SearchSessionMemory,
  SessionMemorySearchQuery,
} from '../../../ports/inbound/session-memory-use-case-ports.js';
import type {
  PromptRunSessionSearchResults,
} from '../../../../domain/prompt-run/index.js';
import {
  PromptRunSessionSearch,
} from '../../../../domain/prompt-run/index.js';
import type {
  SessionSearchPublisher,
} from '../../../ports/outbound/publisher/chat-prompt-client-publisher.js';
import type {
  SessionPersistenceResolver,
} from '../../../ports/outbound/session/session-persistence.js';

export class SessionSearchWorkflowService implements SearchSessionMemory {
  constructor(
    private readonly sessionPersistenceResolver: SessionPersistenceResolver,
    private readonly publisher: SessionSearchPublisher,
  ) {}

  async search(input: SessionMemorySearchQuery): Promise<PromptRunSessionSearchResults> {
    const sessionSearch = PromptRunSessionSearch.from(input);
    const persist = this.sessionPersistenceResolver.resolve({ workspacePath: input.workspacePath });
    if (!persist) return sessionSearch.emptyResults();

    const recallRequest = sessionSearch.recallRequest(persist.sessionId);
    if (!recallRequest) return sessionSearch.emptyResults();

    const hits = await persist.store
      .search(recallRequest)
      .catch(() => []);

    return sessionSearch.results(hits);
  }

  async publishResults(
    client: ChatPromptClientPort,
    input: SessionMemorySearchQuery,
  ): Promise<void> {
    this.publisher.sessionSearchResults(client, await this.search(input));
  }
}
