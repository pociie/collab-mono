import type {
  EvaluateRuntimeModeTransition,
  EvaluateRuntimeModeTransitionInput,
} from '../../../../ports/inbound/chat-runtime-use-case-ports.js';
import type {
  PromptRunShadowModeBindingHandle,
  PromptRunShadowModeBindingSeed,
  PromptRunShadowModeBindingSeedClaimant,
  PromptRunShadowModeBindingSeedReceipt,
  PromptRunShadowModeTransitionReceipt,
  PromptRunShadowModeTransitionReceiptIssuer,
} from '../../../../ports/outbound/run/prompt-run-shadow-mode-binding-registry.js';

export interface AuthorizePromptRunShadowModeTransitionInput {
  readonly handle: PromptRunShadowModeBindingHandle;
  readonly expectedRevision: number;
  readonly reservationId: string;
  readonly priorMode: unknown;
  readonly reason: unknown;
  readonly sessionState: unknown;
  readonly workspace: unknown;
  readonly checks: unknown;
  readonly evidenceRefs: unknown;
  readonly successorSeedReceipt: PromptRunShadowModeBindingSeedReceipt;
}

/**
 * Dormant P2-A boundary. No request consumer is composed yet; this is the only
 * production caller allowed to turn a fresh Runtime transition result into a receipt.
 */
export class PromptRunShadowModeTransitionAuthorizer {
  constructor(
    private readonly evaluator: EvaluateRuntimeModeTransition,
    private readonly seedClaimant: PromptRunShadowModeBindingSeedClaimant,
    private readonly receiptIssuer: PromptRunShadowModeTransitionReceiptIssuer,
  ) {}

  authorize(
    input: AuthorizePromptRunShadowModeTransitionInput,
  ): PromptRunShadowModeTransitionReceipt {
    exactInput(input);
    return this.seedClaimant.claim(input.successorSeedReceipt, successorSeed => {
      const decision = this.evaluator.conduct(transitionInputFromSeed(input, successorSeed));
      if (
        decision.decision !== 'allow' ||
        decision.sessionState !== 'active' ||
        Object.prototype.hasOwnProperty.call(decision, 'stopReason')
      ) {
        throw new Error('shadow binding Runtime transition denied');
      }
      return this.receiptIssuer.issue({
        handle: input.handle,
        expectedRevision: input.expectedRevision,
        reservationId: input.reservationId,
        decision,
        successorSeed,
      });
    });
  }
}

function transitionInputFromSeed(
  input: AuthorizePromptRunShadowModeTransitionInput,
  seed: PromptRunShadowModeBindingSeed,
): EvaluateRuntimeModeTransitionInput {
  if (
    input.workspace === null ||
    typeof input.workspace !== 'object' ||
    Object.getPrototypeOf(input.workspace) !== Object.prototype
  ) {
    throw new Error('shadow binding transition workspace invalid');
  }
  const descriptors = Object.getOwnPropertyDescriptors(input.workspace);
  const workspaceKeys =
    seed.workspaceStatus === 'present_untrusted' ? ['status', 'root'] : ['status'];
  if (
    Reflect.ownKeys(input.workspace).length !== workspaceKeys.length ||
    Reflect.ownKeys(input.workspace).some(key => {
      if (typeof key !== 'string' || !workspaceKeys.includes(key)) return true;
      const descriptor = descriptors[key];
      return descriptor === undefined || !('value' in descriptor) || descriptor.enumerable !== true;
    }) ||
    descriptors['status']?.value !== seed.workspaceStatus
  ) {
    throw new Error('shadow binding transition workspace invalid');
  }
  return Object.freeze({
    priorMode: input.priorMode,
    requestedMode: seed.mode,
    reason: input.reason,
    policyVersion: seed.policyVersion,
    sessionState: input.sessionState,
    capabilityRequests: seed.capabilityRequests,
    workspace: input.workspace,
    capabilityDecision: seed.capabilityDecision,
    budget: seed.budget,
    checks: input.checks,
    evidenceRefs: input.evidenceRefs,
  });
}

function exactInput(input: AuthorizePromptRunShadowModeTransitionInput): void {
  if (
    input === null ||
    typeof input !== 'object' ||
    Object.getPrototypeOf(input) !== Object.prototype
  ) {
    throw new Error('shadow binding transition authorization invalid');
  }
  const required = [
    'handle',
    'expectedRevision',
    'reservationId',
    'priorMode',
    'reason',
    'sessionState',
    'workspace',
    'checks',
    'evidenceRefs',
    'successorSeedReceipt',
  ];
  const keys = Reflect.ownKeys(input);
  const descriptors = Object.getOwnPropertyDescriptors(input);
  if (
    keys.length !== required.length ||
    keys.some(key => {
      if (typeof key !== 'string' || !required.includes(key)) return true;
      const descriptor = descriptors[key];
      return descriptor === undefined || !('value' in descriptor) || descriptor.enumerable !== true;
    })
  ) {
    throw new Error('shadow binding transition authorization invalid');
  }
}
