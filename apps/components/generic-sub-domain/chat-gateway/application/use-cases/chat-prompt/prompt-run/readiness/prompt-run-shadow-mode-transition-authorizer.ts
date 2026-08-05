import type { EvaluateRuntimeModeTransition } from '../../../../ports/inbound/chat-runtime-use-case-ports.js';
import type {
  PromptRunShadowModeFreshDerivationClaimant,
  PromptRunShadowModeFreshDerivationReceipt,
  PromptRunShadowModeReservationChallenge,
  PromptRunShadowModeRunCancellationChallenge,
  PromptRunShadowModeRunCancellationClaimant,
  PromptRunShadowModeTransitionReceipt,
  PromptRunShadowModeTransitionReceiptIssuer,
} from '../../../../ports/outbound/run/prompt-run-shadow-mode-binding-registry.js';

export interface AuthorizePromptRunShadowModeTransitionInput {
  readonly derivation: PromptRunShadowModeFreshDerivationReceipt;
  readonly reservation: PromptRunShadowModeReservationChallenge;
  readonly cancellation: PromptRunShadowModeRunCancellationChallenge;
}

/**
 * Dormant B0 boundary. Its caller can provide only three opaque process-local proofs;
 * no production lifecycle consumer is composed until B2 owns prepared-successor proof.
 */
export class PromptRunShadowModeTransitionAuthorizer {
  constructor(
    private readonly evaluator: EvaluateRuntimeModeTransition,
    private readonly derivationClaimant: PromptRunShadowModeFreshDerivationClaimant,
    private readonly cancellationClaimant: PromptRunShadowModeRunCancellationClaimant,
    private readonly receiptIssuer: PromptRunShadowModeTransitionReceiptIssuer,
  ) {}

  authorize(
    input: AuthorizePromptRunShadowModeTransitionInput,
  ): PromptRunShadowModeTransitionReceipt {
    exactInput(input);
    return this.derivationClaimant.claim(input.derivation, material =>
      this.receiptIssuer.issue({
        challenge: input.reservation,
        correlation: material.correlation,
        evaluate: reservationFacts =>
          this.cancellationClaimant.evaluate(
            input.cancellation,
            { generation: material.generation, correlation: material.correlation },
            cancellationFacts => {
              const decision = this.evaluator.conduct({
                priorMode: reservationFacts.priorMode,
                requestedMode: material.successorSeed.mode,
                reason: material.reason,
                policyVersion: material.successorSeed.policyVersion,
                sessionState: reservationFacts.sessionState,
                capabilityRequests: material.successorSeed.capabilityRequests,
                workspace: material.workspace,
                capabilityDecision: material.successorSeed.capabilityDecision,
                budget: material.successorSeed.budget,
                checks: {
                  contextReevaluated: true,
                  capabilityReevaluated: true,
                  budgetReevaluated: true,
                  cancellationChecked: cancellationFacts.cancellationChecked,
                  freshWorkerCostBudget: true,
                },
                evidenceRefs: material.evidenceRefs,
              });
              if (
                decision.decision !== 'allow' ||
                decision.sessionState !== 'active' ||
                decision.reason !== material.reason ||
                decision.checks.contextReevaluated !== true ||
                decision.checks.capabilityReevaluated !== true ||
                decision.checks.budgetReevaluated !== true ||
                decision.checks.cancellationChecked !== true ||
                decision.checks.freshWorkerCostBudget !== true ||
                Object.prototype.hasOwnProperty.call(decision, 'stopReason')
              ) {
                throw new Error('shadow binding Runtime transition denied');
              }
              return Object.freeze({
                decision,
                successorSeed: material.successorSeed,
                successorOrchestratorRunId: cancellationFacts.successorOrchestratorRunId,
              });
            },
          ),
      }),
    );
  }
}

function exactInput(input: AuthorizePromptRunShadowModeTransitionInput): void {
  if (
    input === null ||
    typeof input !== 'object' ||
    Object.getPrototypeOf(input) !== Object.prototype
  ) {
    throw new Error('shadow binding transition authorization invalid');
  }
  const required = ['derivation', 'reservation', 'cancellation'];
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
