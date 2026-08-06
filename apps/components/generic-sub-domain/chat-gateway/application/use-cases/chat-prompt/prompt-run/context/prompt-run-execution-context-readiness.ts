import type { PromptRunRequestRef } from '../../../../../domain/prompt-run/index.js';
import type { ContinuationSignal } from '../../../../ports/inbound/chat-conversation-use-case-ports.js';
import type { PromptRunContinuationRecoverySnapshot } from '../../../../../domain/prompt-run/index.js';
import type { PromptRunContextRef } from '../../../../../domain/prompt-run/index.js';
import type { SessionPersistence } from '../../../../ports/outbound/session/session-persistence.js';
import { recoverPromptRunContinuation } from './prompt-run-continuation-recovery.js';
import {
  createPromptRunExecutionContextReadinessContext,
  type PromptRunExecutionContextReadinessContext,
  type PromptRunExecutionContextReadinessContextInput,
} from './prompt-run-execution-context-readiness-collaborators.js';
import type { PromptRouteContext } from '../../prompt-route/index.js';

export type {
  PromptRunContextHydrator,
  PromptRunExecutionContextReadinessContext,
  PromptRunExecutionContextReadinessContextInput,
} from './prompt-run-execution-context-readiness-collaborators.js';

export interface PromptRunExecutionContextReadinessSnapshot {
  readonly persist?: SessionPersistence;
  readonly continuationState?: PromptRunContinuationRecoverySnapshot['continuationState'];
  readonly handoffReload: PromptRunContinuationRecoverySnapshot['handoffReload'];
  readonly contextRefs: readonly PromptRunContextRef[];
  readonly compactedKinds: readonly string[];
}

export interface PromptRunExecutionContextReadinessInput {
  readonly signal: ContinuationSignal;
  readonly workspacePath?: string;
  readonly teamId?: string;
  readonly workSessionId?: string;
  readonly requestRef: PromptRunRequestRef;
  readonly instruction: string;
  readonly routeContext: PromptRouteContext;
  readonly contextRefs?: readonly PromptRunContextRef[];
}

export class PromptRunExecutionContextReadiness {
  private constructor(private readonly input: PromptRunExecutionContextReadinessContext) {}

  static from(
    input: PromptRunExecutionContextReadinessContextInput,
  ): PromptRunExecutionContextReadiness {
    return new PromptRunExecutionContextReadiness(
      createPromptRunExecutionContextReadinessContext(input),
    );
  }

  async prepare(
    input: PromptRunExecutionContextReadinessInput,
  ): Promise<PromptRunExecutionContextReadinessSnapshot> {
    const persist = this.input.sessionPersistenceResolver.resolve({
      workspacePath: input.workspacePath,
      teamId: input.teamId,
      ...(input.workSessionId ? { workSessionId: input.workSessionId } : {}),
    });
    const continuationRecovery = await recoverPromptRunContinuation({
      signal: input.signal,
      persist,
      workspacePath: input.workspacePath,
      requestRef: input.requestRef,
      instruction: input.instruction,
      routeContext: input.routeContext,
      contextRefs: input.contextRefs,
      handoffReloadRequests: this.input.handoffReloadRequests,
    });
    const hydration = await this.input.contextHydration.hydrate({
      refs: input.contextRefs,
      workspacePath: input.workspacePath,
      teamId: input.teamId,
      persist,
    });
    return {
      persist,
      continuationState: continuationRecovery.continuationState,
      handoffReload: continuationRecovery.handoffReload,
      contextRefs: hydration.contextRefs,
      compactedKinds: hydration.compactedKinds,
    };
  }
}
