import type { PromptRunRequestRef } from '../../../../../domain/prompt-run/index.js';
import type { ContinuationSignal } from '../../../../ports/inbound/chat-conversation-use-case-ports.js';
import type { PromptRunContinuationRecoverySnapshot } from '../../../../../domain/prompt-run/index.js';
import { PromptRunContinuationRecoverySettlement } from '../../../../../domain/prompt-run/index.js';
import type { PromptRunContextRef } from '../../../../../domain/prompt-run/index.js';
import type { SessionPersistence } from '../../../../ports/outbound/session/session-persistence.js';
import type { HandoffReloadRequestStore } from '../../../../ports/outbound/session/handoff-reload-request-store.js';
import type { PromptRouteContext } from '../../prompt-route/index.js';

export async function recoverPromptRunContinuation(input: {
  readonly signal: ContinuationSignal;
  readonly persist?: SessionPersistence;
  readonly workspacePath?: string;
  readonly requestRef: PromptRunRequestRef;
  readonly instruction: string;
  readonly routeContext: PromptRouteContext;
  readonly contextRefs?: readonly PromptRunContextRef[];
  readonly handoffReloadRequests?: HandoffReloadRequestStore;
}): Promise<PromptRunContinuationRecoverySnapshot> {
  const recallHits =
    input.signal.present && input.persist
      ? await input.persist.store
          .search({
            sessionId: input.persist.sessionId,
            query: input.instruction,
            kinds: ['run_output', 'trace', 'manifest_context'],
            limit: 6,
          })
          .catch(() => [])
      : [];
  const pendingHandoffReloadRequests = input.handoffReloadRequests
    ? await input.handoffReloadRequests.pendingRequests({
        workspacePath: input.workspacePath,
        sessionId: input.persist?.sessionId,
      })
    : [];

  return PromptRunContinuationRecoverySettlement.recover({
    signal: input.signal,
    requestRef: input.requestRef,
    instruction: input.instruction,
    routeContext: input.routeContext.continuationRouteContext(),
    contextRefs: input.contextRefs,
    recallHits,
    handoffReloadRequests: pendingHandoffReloadRequests,
  }).snapshot();
}
