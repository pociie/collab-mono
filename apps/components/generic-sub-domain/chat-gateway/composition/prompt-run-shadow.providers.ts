import type { Provider } from '@nestjs/common';
import { InMemoryPromptRunShadowModeObservationRecorder } from '../adapters/outbound/memory/in-memory-prompt-run-shadow-mode-observation-recorder.js';
import {
  InMemoryPromptRunShadowModeBindingRegistry,
  InMemoryPromptRunShadowModeBindingSeedAuthority,
  InMemoryPromptRunShadowModeFreshDerivationAuthority,
} from '../adapters/outbound/memory/in-memory-prompt-run-shadow-mode-binding-registry.js';
import { InMemoryPromptRunShadowModePreparedSuccessorAuthority } from '../adapters/outbound/memory/in-memory-prompt-run-shadow-mode-prepared-successor-authority.js';
import {
  DECIDE_CONVERSATION_PURPOSE,
  type DecideConversationPurpose,
} from '../application/ports/inbound/chat-conversation-use-case-ports.js';
import {
  DERIVE_RUNTIME_EXECUTION_PROFILE,
  EVALUATE_RUNTIME_MODE_TRANSITION,
  type DeriveRuntimeExecutionProfile,
  type EvaluateRuntimeModeTransition,
} from '../application/ports/inbound/chat-runtime-use-case-ports.js';
import {
  PROMPT_RUN_SHADOW_CAPABILITY_READER,
  type PromptRunShadowCapabilityReader,
} from '../application/ports/outbound/run/prompt-run-shadow-capability-reader.js';
import {
  PROMPT_RUN_SHADOW_LEGACY_AUTO_ROUTE_OBSERVER,
  PROMPT_RUN_SHADOW_MODE_OBSERVATION_RECORDER,
  type PromptRunShadowModeObservationRecorder,
} from '../application/ports/outbound/run/prompt-run-shadow-mode-observation-recorder.js';
import type {
  PromptRunShadowModeBindingRegistry,
  PromptRunShadowModeBindingSeedClaimant,
  PromptRunShadowModeBindingSeedIssuer,
  PromptRunShadowModeFreshDerivationClaimant,
  PromptRunShadowModeFreshDerivationIssuer,
  PromptRunShadowModePreparedSuccessorIssuer,
  PromptRunShadowModePreparedSuccessorClaimant,
  PromptRunShadowModeReservationChallengeIssuer,
  PromptRunShadowModeRunCancellationChallengeIssuer,
  PromptRunShadowModeRunCancellationClaimant,
  PromptRunShadowModeTransitionReceiptIssuer,
} from '../application/ports/outbound/run/prompt-run-shadow-mode-binding-registry.js';
import { RUN_STORE, type RunStore } from '../application/ports/outbound/run/run-store.js';
import {
  PROMPT_RUN_SHADOW_WORKSTREAM_READER,
  type PromptRunShadowWorkstreamReader,
} from '../application/ports/outbound/run/prompt-run-shadow-workstream-reader.js';
import {
  PROMPT_RUN_SHADOW_POSTURE_READER,
  type PromptRunShadowPostureReadInput,
  type PromptRunShadowPostureReader,
} from '../application/ports/outbound/run/prompt-run-shadow-posture-reader.js';
import {
  PROMPT_RUN_TRUSTED_SHADOW_MODE_READER,
  type PromptRunTrustedShadowModeReader,
} from '../application/ports/outbound/run/prompt-run-trusted-shadow-mode-reader.js';
import {
  PromptRunShadowModeContinuationReadiness,
  PromptRunShadowModeReadiness,
  type PromptRunAgentRuntimeModelDecisionEvidenceReader,
} from '../application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-shadow-mode-readiness.js';
import { PromptRunShadowModeTransitionAuthorizer } from '../application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-shadow-mode-transition-authorizer.js';
import { PromptRunShadowModeBindingLifetimeOwner } from '../application/use-cases/chat-prompt/prompt-run/lifetime/prompt-run-shadow-mode-binding-lifetime-owner.js';
import { PromptRunShadowModeContinuationTransferCoordinator } from '../application/use-cases/chat-prompt/prompt-run/context/prompt-run-shadow-mode-continuation-transfer-coordinator.js';
import { PromptRunShadowModePreparedSuccessorOwner } from '../application/use-cases/chat-prompt/prompt-run/context/prompt-run-shadow-mode-prepared-successor.js';
import {
  PromptRunShadowModeRunCancellationAuthority,
  type PromptRunShadowModeCancellationRuns,
} from '../application/use-cases/chat-prompt/prompt-run/lifetime/prompt-run-shadow-mode-run-cancellation-authority.js';
import type { PromptRunShadowModeObserver } from '../application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-opening-readiness-collaborators.js';
import { PROMPT_RUN_AGENT_RUNTIME_MODEL_DECISION_EVIDENCE_UNAVAILABLE } from '../domain/prompt-run/shadow-mode/prompt-run-shadow-mismatch-classifier.js';
import {
  GATE_ENFORCEMENT_POSTURE_MAPPER,
  type GatewayGatePostureMapper,
} from './gate-enforcement.providers.js';
import {
  PROMPT_RUN_SHADOW_MODE_BINDING_REGISTRY,
  PROMPT_RUN_SHADOW_MODE_BINDING_KERNEL,
  PROMPT_RUN_SHADOW_MODE_BINDING_SEED_AUTHORITY,
  PROMPT_RUN_SHADOW_MODE_BINDING_SEED_CLAIMANT,
  PROMPT_RUN_SHADOW_MODE_BINDING_SEED_ISSUER,
  PROMPT_RUN_SHADOW_MODE_FRESH_DERIVATION_AUTHORITY,
  PROMPT_RUN_SHADOW_MODE_FRESH_DERIVATION_CLAIMANT,
  PROMPT_RUN_SHADOW_MODE_FRESH_DERIVATION_ISSUER,
  PROMPT_RUN_SHADOW_MODE_PREPARED_SUCCESSOR_AUTHORITY,
  PROMPT_RUN_SHADOW_MODE_PREPARED_SUCCESSOR_CLAIMANT,
  PROMPT_RUN_SHADOW_MODE_OBSERVER,
  PROMPT_RUN_SHADOW_MODE_RESERVATION_CHALLENGE_ISSUER,
  PROMPT_RUN_SHADOW_MODE_RUN_CANCELLATION_AUTHORITY,
  PROMPT_RUN_SHADOW_MODE_RUN_CANCELLATION_CHALLENGE_ISSUER,
  PROMPT_RUN_SHADOW_MODE_RUN_CANCELLATION_CLAIMANT,
  PROMPT_RUN_SHADOW_MODE_TRANSITION_RECEIPT_ISSUER,
} from './chat-gateway.tokens.js';

export const PROMPT_RUN_SHADOW_MODE_ENVIRONMENT = Symbol('PROMPT_RUN_SHADOW_MODE_ENVIRONMENT');
export const PROMPT_RUN_AGENT_RUNTIME_MODEL_DECISION_EVIDENCE_READER = Symbol(
  'PROMPT_RUN_AGENT_RUNTIME_MODEL_DECISION_EVIDENCE_READER',
);
export const PROMPT_RUN_SHADOW_MODE_SETTING = 'COLLAB_PROMPT_RUN_SHADOW_MODE';

export type PromptRunShadowModeEnvironment = Readonly<Record<string, string | undefined>>;

const DISABLED_PROMPT_RUN_SHADOW_MODE_OBSERVER: PromptRunShadowModeObserver = Object.freeze({
  observe: () => undefined,
});

export function selectPromptRunShadowModeObserver(
  readiness: PromptRunShadowModeReadiness,
  environment: PromptRunShadowModeEnvironment,
): PromptRunShadowModeObserver {
  const setting = environment[PROMPT_RUN_SHADOW_MODE_SETTING];
  return setting === undefined || setting === 'enabled'
    ? readiness
    : DISABLED_PROMPT_RUN_SHADOW_MODE_OBSERVER;
}

export const PROMPT_RUN_SHADOW_PROVIDERS: Provider[] = [
  {
    provide: PROMPT_RUN_SHADOW_MODE_ENVIRONMENT,
    useFactory: (): PromptRunShadowModeEnvironment => process.env,
  },
  {
    provide: PROMPT_RUN_TRUSTED_SHADOW_MODE_READER,
    useFactory: (): PromptRunTrustedShadowModeReader => Object.freeze({ read: () => undefined }),
  },
  {
    provide: PROMPT_RUN_SHADOW_WORKSTREAM_READER,
    useFactory: (): PromptRunShadowWorkstreamReader =>
      Object.freeze({ read: () => Object.freeze([]) }),
  },
  {
    provide: PROMPT_RUN_SHADOW_CAPABILITY_READER,
    useFactory: (): PromptRunShadowCapabilityReader =>
      Object.freeze({ read: () => Object.freeze([]) }),
  },
  {
    provide: PROMPT_RUN_AGENT_RUNTIME_MODEL_DECISION_EVIDENCE_READER,
    useFactory: (): PromptRunAgentRuntimeModelDecisionEvidenceReader =>
      Object.freeze({
        read: () => PROMPT_RUN_AGENT_RUNTIME_MODEL_DECISION_EVIDENCE_UNAVAILABLE,
      }),
  },
  {
    provide: PROMPT_RUN_SHADOW_POSTURE_READER,
    inject: [GATE_ENFORCEMENT_POSTURE_MAPPER],
    useFactory: (postureMapper: GatewayGatePostureMapper): PromptRunShadowPostureReader =>
      Object.freeze({
        read(input: PromptRunShadowPostureReadInput) {
          return postureMapper.map({
            ownerModule: 'agent-runtime',
            requestRefId: input.requestRefId,
            ...(input.candidateWorkspacePath === undefined
              ? {}
              : { workspaceRoot: input.candidateWorkspacePath }),
          }).runtimePosture.mode;
        },
      }),
  },
  {
    provide: PROMPT_RUN_SHADOW_MODE_OBSERVATION_RECORDER,
    useFactory: (): PromptRunShadowModeObservationRecorder =>
      new InMemoryPromptRunShadowModeObservationRecorder(),
  },
  {
    provide: PROMPT_RUN_SHADOW_LEGACY_AUTO_ROUTE_OBSERVER,
    useExisting: PROMPT_RUN_SHADOW_MODE_OBSERVATION_RECORDER,
  },
  {
    provide: PROMPT_RUN_SHADOW_MODE_BINDING_SEED_AUTHORITY,
    useFactory: (): InMemoryPromptRunShadowModeBindingSeedAuthority =>
      new InMemoryPromptRunShadowModeBindingSeedAuthority(),
  },
  {
    provide: PROMPT_RUN_SHADOW_MODE_BINDING_SEED_ISSUER,
    inject: [PROMPT_RUN_SHADOW_MODE_BINDING_SEED_AUTHORITY],
    useFactory: (
      authority: InMemoryPromptRunShadowModeBindingSeedAuthority,
    ): PromptRunShadowModeBindingSeedIssuer =>
      Object.freeze({ issue: authority.issue.bind(authority) }),
  },
  {
    provide: PROMPT_RUN_SHADOW_MODE_BINDING_SEED_CLAIMANT,
    inject: [PROMPT_RUN_SHADOW_MODE_BINDING_SEED_AUTHORITY],
    useFactory: (
      authority: InMemoryPromptRunShadowModeBindingSeedAuthority,
    ): PromptRunShadowModeBindingSeedClaimant =>
      Object.freeze({ claim: authority.claim.bind(authority) }),
  },
  {
    provide: PROMPT_RUN_SHADOW_MODE_BINDING_KERNEL,
    inject: [PROMPT_RUN_SHADOW_MODE_BINDING_SEED_CLAIMANT],
    useFactory: (
      seedClaimant: PromptRunShadowModeBindingSeedClaimant,
    ): InMemoryPromptRunShadowModeBindingRegistry =>
      new InMemoryPromptRunShadowModeBindingRegistry({ now: Date.now, seedClaimant }),
  },
  {
    provide: PROMPT_RUN_SHADOW_MODE_PREPARED_SUCCESSOR_AUTHORITY,
    useFactory: (): InMemoryPromptRunShadowModePreparedSuccessorAuthority =>
      new InMemoryPromptRunShadowModePreparedSuccessorAuthority(),
  },
  {
    provide: PROMPT_RUN_SHADOW_MODE_PREPARED_SUCCESSOR_CLAIMANT,
    inject: [PROMPT_RUN_SHADOW_MODE_PREPARED_SUCCESSOR_AUTHORITY],
    useFactory: (
      authority: InMemoryPromptRunShadowModePreparedSuccessorAuthority,
    ): PromptRunShadowModePreparedSuccessorClaimant =>
      Object.freeze({ claim: authority.claim.bind(authority) }),
  },
  {
    provide: PROMPT_RUN_SHADOW_MODE_FRESH_DERIVATION_AUTHORITY,
    useFactory: (): InMemoryPromptRunShadowModeFreshDerivationAuthority =>
      new InMemoryPromptRunShadowModeFreshDerivationAuthority(),
  },
  {
    provide: PROMPT_RUN_SHADOW_MODE_FRESH_DERIVATION_ISSUER,
    inject: [PROMPT_RUN_SHADOW_MODE_FRESH_DERIVATION_AUTHORITY],
    useFactory: (
      authority: InMemoryPromptRunShadowModeFreshDerivationAuthority,
    ): PromptRunShadowModeFreshDerivationIssuer =>
      Object.freeze({ issue: authority.issue.bind(authority) }),
  },
  {
    provide: PROMPT_RUN_SHADOW_MODE_FRESH_DERIVATION_CLAIMANT,
    inject: [PROMPT_RUN_SHADOW_MODE_FRESH_DERIVATION_AUTHORITY],
    useFactory: (
      authority: InMemoryPromptRunShadowModeFreshDerivationAuthority,
    ): PromptRunShadowModeFreshDerivationClaimant =>
      Object.freeze({ claim: authority.claim.bind(authority) }),
  },
  {
    provide: PROMPT_RUN_SHADOW_MODE_RUN_CANCELLATION_AUTHORITY,
    inject: [RUN_STORE],
    useFactory: (store: RunStore): PromptRunShadowModeRunCancellationAuthority => {
      const runs: PromptRunShadowModeCancellationRuns = Object.freeze({
        getOrchestratorRun: store.getOrchestratorRun.bind(store),
        getSubAgentRun: store.getSubAgentRun.bind(store),
        isCancelled: store.isCancelled.bind(store),
      });
      return new PromptRunShadowModeRunCancellationAuthority(runs);
    },
  },
  {
    provide: PROMPT_RUN_SHADOW_MODE_RUN_CANCELLATION_CHALLENGE_ISSUER,
    inject: [PROMPT_RUN_SHADOW_MODE_RUN_CANCELLATION_AUTHORITY],
    useFactory: (
      authority: PromptRunShadowModeRunCancellationAuthority,
    ): PromptRunShadowModeRunCancellationChallengeIssuer =>
      Object.freeze({ issue: authority.issue.bind(authority) }),
  },
  {
    provide: PROMPT_RUN_SHADOW_MODE_RUN_CANCELLATION_CLAIMANT,
    inject: [PROMPT_RUN_SHADOW_MODE_RUN_CANCELLATION_AUTHORITY],
    useFactory: (
      authority: PromptRunShadowModeRunCancellationAuthority,
    ): PromptRunShadowModeRunCancellationClaimant =>
      Object.freeze({ evaluate: authority.evaluate.bind(authority) }),
  },
  {
    provide: PROMPT_RUN_SHADOW_MODE_BINDING_REGISTRY,
    inject: [PROMPT_RUN_SHADOW_MODE_BINDING_KERNEL],
    useFactory: (
      kernel: InMemoryPromptRunShadowModeBindingRegistry,
    ): PromptRunShadowModeBindingRegistry =>
      Object.freeze({
        createCandidate: kernel.createCandidate.bind(kernel),
        attach: kernel.attach.bind(kernel),
        retain: kernel.retain.bind(kernel),
        reserve: kernel.reserve.bind(kernel),
        consume: kernel.consume.bind(kernel),
        terminal: kernel.terminal.bind(kernel),
        cancel: kernel.cancel.bind(kernel),
        expire: kernel.expire.bind(kernel),
      }),
  },
  {
    provide: PromptRunShadowModeBindingLifetimeOwner,
    inject: [
      PROMPT_RUN_SHADOW_MODE_BINDING_REGISTRY,
      PROMPT_RUN_SHADOW_MODE_RESERVATION_CHALLENGE_ISSUER,
    ],
    useFactory: (
      registry: PromptRunShadowModeBindingRegistry,
      reservationChallengeIssuer: PromptRunShadowModeReservationChallengeIssuer,
    ): PromptRunShadowModeBindingLifetimeOwner =>
      new PromptRunShadowModeBindingLifetimeOwner(
        registry,
        undefined,
        undefined,
        reservationChallengeIssuer,
      ),
  },
  {
    provide: PromptRunShadowModePreparedSuccessorOwner,
    inject: [PROMPT_RUN_SHADOW_MODE_PREPARED_SUCCESSOR_AUTHORITY],
    useFactory: (
      authority: InMemoryPromptRunShadowModePreparedSuccessorAuthority,
    ): PromptRunShadowModePreparedSuccessorOwner => {
      const issuer: PromptRunShadowModePreparedSuccessorIssuer = Object.freeze({
        issue: authority.issue.bind(authority),
      });
      return new PromptRunShadowModePreparedSuccessorOwner(issuer);
    },
  },
  {
    provide: PromptRunShadowModeTransitionAuthorizer,
    inject: [
      EVALUATE_RUNTIME_MODE_TRANSITION,
      PROMPT_RUN_SHADOW_MODE_FRESH_DERIVATION_CLAIMANT,
      PROMPT_RUN_SHADOW_MODE_RUN_CANCELLATION_CLAIMANT,
      PROMPT_RUN_SHADOW_MODE_TRANSITION_RECEIPT_ISSUER,
    ],
    useFactory: (
      evaluator: EvaluateRuntimeModeTransition,
      freshDerivationClaimant: PromptRunShadowModeFreshDerivationClaimant,
      runCancellationClaimant: PromptRunShadowModeRunCancellationClaimant,
      transitionReceiptIssuer: PromptRunShadowModeTransitionReceiptIssuer,
    ): PromptRunShadowModeTransitionAuthorizer =>
      new PromptRunShadowModeTransitionAuthorizer(
        evaluator,
        freshDerivationClaimant,
        runCancellationClaimant,
        transitionReceiptIssuer,
      ),
  },
  {
    provide: PromptRunShadowModeContinuationTransferCoordinator,
    inject: [
      PromptRunShadowModeBindingLifetimeOwner,
      PromptRunShadowModePreparedSuccessorOwner,
      PROMPT_RUN_SHADOW_MODE_RUN_CANCELLATION_CHALLENGE_ISSUER,
      PromptRunShadowModeTransitionAuthorizer,
    ],
    useFactory: (
      lifetimeOwner: PromptRunShadowModeBindingLifetimeOwner,
      preparedOwner: PromptRunShadowModePreparedSuccessorOwner,
      runCancellationChallengeIssuer: PromptRunShadowModeRunCancellationChallengeIssuer,
      transitionAuthorizer: PromptRunShadowModeTransitionAuthorizer,
    ): PromptRunShadowModeContinuationTransferCoordinator =>
      new PromptRunShadowModeContinuationTransferCoordinator(
        lifetimeOwner,
        preparedOwner,
        runCancellationChallengeIssuer,
        transitionAuthorizer,
      ),
  },
  {
    provide: PROMPT_RUN_SHADOW_MODE_RESERVATION_CHALLENGE_ISSUER,
    inject: [PROMPT_RUN_SHADOW_MODE_BINDING_KERNEL],
    useFactory: (
      kernel: InMemoryPromptRunShadowModeBindingRegistry,
    ): PromptRunShadowModeReservationChallengeIssuer =>
      Object.freeze({ challenge: kernel.challenge.bind(kernel) }),
  },
  {
    provide: PROMPT_RUN_SHADOW_MODE_TRANSITION_RECEIPT_ISSUER,
    inject: [PROMPT_RUN_SHADOW_MODE_BINDING_KERNEL],
    useFactory: (
      kernel: InMemoryPromptRunShadowModeBindingRegistry,
    ): PromptRunShadowModeTransitionReceiptIssuer =>
      Object.freeze({ issue: kernel.issue.bind(kernel) }),
  },
  {
    provide: PromptRunShadowModeReadiness,
    inject: [
      DECIDE_CONVERSATION_PURPOSE,
      DERIVE_RUNTIME_EXECUTION_PROFILE,
      PROMPT_RUN_TRUSTED_SHADOW_MODE_READER,
      PROMPT_RUN_SHADOW_WORKSTREAM_READER,
      PROMPT_RUN_SHADOW_CAPABILITY_READER,
      PROMPT_RUN_SHADOW_POSTURE_READER,
      PROMPT_RUN_AGENT_RUNTIME_MODEL_DECISION_EVIDENCE_READER,
      PROMPT_RUN_SHADOW_MODE_OBSERVATION_RECORDER,
    ],
    useFactory: (
      decideConversationPurpose: DecideConversationPurpose,
      deriveRuntimeExecutionProfile: DeriveRuntimeExecutionProfile,
      trustedModeReader: PromptRunTrustedShadowModeReader,
      workstreamReader: PromptRunShadowWorkstreamReader,
      capabilityReader: PromptRunShadowCapabilityReader,
      postureReader: PromptRunShadowPostureReader,
      modelDecisionEvidenceReader: PromptRunAgentRuntimeModelDecisionEvidenceReader,
      recorder: PromptRunShadowModeObservationRecorder,
    ): PromptRunShadowModeReadiness =>
      new PromptRunShadowModeReadiness({
        decideConversationPurpose,
        deriveRuntimeExecutionProfile,
        trustedModeReader,
        workstreamReader,
        capabilityReader,
        postureReader,
        modelDecisionEvidenceReader,
        recorder,
      }),
  },
  {
    provide: PromptRunShadowModeContinuationReadiness,
    inject: [
      DECIDE_CONVERSATION_PURPOSE,
      DERIVE_RUNTIME_EXECUTION_PROFILE,
      PROMPT_RUN_TRUSTED_SHADOW_MODE_READER,
      PROMPT_RUN_SHADOW_WORKSTREAM_READER,
      PROMPT_RUN_SHADOW_CAPABILITY_READER,
      PROMPT_RUN_SHADOW_POSTURE_READER,
      PROMPT_RUN_SHADOW_MODE_PREPARED_SUCCESSOR_CLAIMANT,
      PROMPT_RUN_SHADOW_MODE_FRESH_DERIVATION_ISSUER,
    ],
    useFactory: (
      decideConversationPurpose: DecideConversationPurpose,
      deriveRuntimeExecutionProfile: DeriveRuntimeExecutionProfile,
      trustedModeReader: PromptRunTrustedShadowModeReader,
      workstreamReader: PromptRunShadowWorkstreamReader,
      capabilityReader: PromptRunShadowCapabilityReader,
      postureReader: PromptRunShadowPostureReader,
      preparedSuccessorClaimant: PromptRunShadowModePreparedSuccessorClaimant,
      freshDerivationIssuer: PromptRunShadowModeFreshDerivationIssuer,
    ): PromptRunShadowModeContinuationReadiness =>
      new PromptRunShadowModeContinuationReadiness({
        decideConversationPurpose,
        deriveRuntimeExecutionProfile,
        trustedModeReader,
        workstreamReader,
        capabilityReader,
        postureReader,
        preparedSuccessorClaimant,
        freshDerivationIssuer,
      }),
  },
  {
    provide: PROMPT_RUN_SHADOW_MODE_OBSERVER,
    inject: [PromptRunShadowModeReadiness, PROMPT_RUN_SHADOW_MODE_ENVIRONMENT],
    useFactory: selectPromptRunShadowModeObserver,
  },
];
