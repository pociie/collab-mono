import type {
  ContinuationSignal,
} from '../snapshot/prompt-run-conversation-snapshots.js';
import type {
  HandoffReloadRequest,
  SessionContinuationState,
} from '../runtime/prompt-run-runtime-snapshots.js';
import type {
  ResolvedHandoffReloadPlan,
} from '../../run-quality/index.js';
import {
  HandoffReloadRequestResolution,
} from '../../run-quality/index.js';
import type {
  PromptRunContinuationContextRef,
  PromptRunContinuationRecallHit,
  PromptRunContinuationRouteContext,
} from './prompt-run-continuation-state-projection.js';
import {
  PromptRunContinuationStateProjection,
} from './prompt-run-continuation-state-projection.js';

export interface PromptRunContinuationRecoverySnapshot {
  readonly continuationState?: SessionContinuationState;
  readonly handoffReload: ResolvedHandoffReloadPlan;
}

export class PromptRunContinuationRecoverySettlement {
  private constructor(
    private readonly input: {
      readonly signal: ContinuationSignal;
      readonly requestRef: {
        readonly id: string;
        readonly label: string;
      };
      readonly instruction: string;
      readonly routeContext: PromptRunContinuationRouteContext;
      readonly contextRefs?: readonly PromptRunContinuationContextRef[];
      readonly recallHits?: readonly PromptRunContinuationRecallHit[];
      readonly handoffReloadRequests?: readonly HandoffReloadRequest[];
      readonly now?: Date;
    },
  ) {}

  static recover(input: {
    readonly signal: ContinuationSignal;
    readonly requestRef: {
      readonly id: string;
      readonly label: string;
    };
    readonly instruction: string;
    readonly routeContext: PromptRunContinuationRouteContext;
    readonly contextRefs?: readonly PromptRunContinuationContextRef[];
    readonly recallHits?: readonly PromptRunContinuationRecallHit[];
    readonly handoffReloadRequests?: readonly HandoffReloadRequest[];
    readonly now?: Date;
  }): PromptRunContinuationRecoverySettlement {
    return new PromptRunContinuationRecoverySettlement(input);
  }

  snapshot(): PromptRunContinuationRecoverySnapshot {
    const continuationStep = PromptRunContinuationStateProjection.stateStep({
      signal: this.input.signal,
      requestRef: this.input.requestRef,
      content: this.input.instruction,
      routeContext: this.input.routeContext,
      contextRefs: this.input.contextRefs,
      recallHits: this.input.recallHits,
      now: this.input.now,
    });
    const continuationState = continuationStep.kind === 'present'
      ? continuationStep.state
      : undefined;
    return {
      continuationState,
      handoffReload: HandoffReloadRequestResolution.resolve({
        requests: this.input.handoffReloadRequests ?? [],
        requestRefId: this.input.requestRef.id,
        continuationStateId: continuationState?.id,
      }),
    };
  }
}
