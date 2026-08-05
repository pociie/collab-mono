import type { DecideConversationPurpose } from '../../../../ports/inbound/chat-conversation-use-case-ports.js';
import type { DeriveRuntimeExecutionProfile } from '../../../../ports/inbound/chat-runtime-use-case-ports.js';
import type {
  PromptRunShadowCapabilityRequest,
  PromptRunShadowWorkstream,
} from '../../../../../domain/prompt-run/index.js';
import type { PromptRunShadowCapabilityReader } from '../../../../ports/outbound/run/prompt-run-shadow-capability-reader.js';
import type {
  PromptRunShadowConfidenceBand,
  PromptRunShadowModeObservation,
  PromptRunShadowModeObservationRecorder,
  PromptRunShadowWorkspaceStatus,
} from '../../../../ports/outbound/run/prompt-run-shadow-mode-observation-recorder.js';
import type { PromptRunShadowWorkstreamReader } from '../../../../ports/outbound/run/prompt-run-shadow-workstream-reader.js';
import type { PromptRunShadowPostureReader } from '../../../../ports/outbound/run/prompt-run-shadow-posture-reader.js';
import type { PromptRunTrustedShadowModeReader } from '../../../../ports/outbound/run/prompt-run-trusted-shadow-mode-reader.js';
import {
  PromptRunShadowMismatchClassifier,
  PromptRunShadowModeSelector,
  PromptRunShadowWorkspaceProjection,
} from '../../../../../domain/prompt-run/index.js';

export interface PromptRunShadowModeReadinessInput {
  readonly requestRefId: string;
  readonly taskRefId?: string;
  readonly content: string;
  readonly candidateWorkspacePath?: string;
  readonly legacy: {
    readonly routeKind: string;
    readonly topology: string;
    readonly modelTier?: string;
    readonly selectedAgentRoles: readonly string[];
    readonly workspaceLookupPerformed: boolean;
  };
}

export interface PromptRunShadowModeReadinessDependencies {
  readonly decideConversationPurpose: DecideConversationPurpose;
  readonly deriveRuntimeExecutionProfile: DeriveRuntimeExecutionProfile;
  readonly trustedModeReader: PromptRunTrustedShadowModeReader;
  readonly workstreamReader: PromptRunShadowWorkstreamReader;
  readonly capabilityReader: PromptRunShadowCapabilityReader;
  readonly recorder: PromptRunShadowModeObservationRecorder;
  readonly postureReader: PromptRunShadowPostureReader;
}

export class PromptRunShadowModeReadiness {
  private readonly selector = new PromptRunShadowModeSelector();
  private readonly workspace = new PromptRunShadowWorkspaceProjection();
  private readonly mismatches = new PromptRunShadowMismatchClassifier();

  constructor(private readonly dependencies: PromptRunShadowModeReadinessDependencies) {}

  observe(input: PromptRunShadowModeReadinessInput): void {
    try {
      const privateCorrelation = Object.freeze({ requestRefId: input.requestRefId });
      const purpose = this.dependencies.decideConversationPurpose.conduct({
        content: input.content,
        ...privateCorrelation,
        ...(input.taskRefId === undefined ? {} : { taskRefId: input.taskRefId }),
      });
      const selection = this.selector.select({
        purpose,
        trusted: this.dependencies.trustedModeReader.read(privateCorrelation),
      });
      const workstreamEvidence = this.dependencies.workstreamReader.read(privateCorrelation);
      const workstreams = validatedWorkstreams(workstreamEvidence);
      const capabilityRequests = copiedCapabilityRequests(
        this.dependencies.capabilityReader.read(privateCorrelation),
      );
      const workspace = this.workspace.project({
        capabilityRequests,
        candidateWorkspacePath: input.candidateWorkspacePath,
      });
      const enforcementPosture = this.dependencies.postureReader.read({
        requestRefId: input.requestRefId,
        ...(input.candidateWorkspacePath === undefined
          ? {}
          : { candidateWorkspacePath: input.candidateWorkspacePath }),
      });
      const shadow = this.dependencies.deriveRuntimeExecutionProfile.conduct({
        mode: selection.mode,
        workstreams,
        capabilityRequests,
        workspace: workspace.state,
        enforcementPosture,
      });
      const policyVersion = validatedPolicyVersion(shadow.execution.policyVersion);
      const ownerSafety = validatedOwnerSafety(shadow);
      const mismatchCategories = this.mismatches.classify({
        selectionRejected: selection.trustedRejected,
        shadow: {
          workflow: shadow.execution.workflow,
          modelTier: shadow.execution.modelTier,
          workstreams: shadow.workstreams,
          workspaceStatus: shadowWorkspaceStatus(shadow.workspace.status),
        },
        legacy: {
          ...input.legacy,
          autoRouteSelected: false,
        },
      });
      this.safeRecord({
        schemaVersion: 1,
        policyVersion,
        ...privateCorrelation,
        purpose: purpose.purpose,
        confidenceBand: confidenceBand(purpose.confidence),
        selectedMode: shadow.execution.mode,
        selectionSource: selection.source,
        workstreams: [...shadow.workstreams],
        capabilityIds: shadow.execution.capabilityRequests.map(request => request.capabilityId),
        trustedEvidenceCount:
          selection.trustedEvidenceCount +
          workstreamEvidence.reduce((count, item) => count + item.evidenceRefs.length, 0) +
          capabilityRequests.reduce((count, item) => count + item.evidenceRefs.length, 0),
        workspaceStatus: shadowWorkspaceStatus(shadow.workspace.status),
        authorityLookupExpected: workspace.authorityLookupExpected,
        enforcementPosture,
        mismatches: mismatchCategories,
        zeroGrant: ownerSafety.zeroGrant,
        hardSafety: ownerSafety.hardSafety,
        finalEdgeEnforcement: ownerSafety.finalEdgeEnforcement,
        rollbackOwner: 'chat-gateway-compatibility',
        rollbackDisposition: 'disable-shadow-observer',
      });
    } catch {
      this.recordUnavailable(input);
    }
  }

  private recordUnavailable(input: PromptRunShadowModeReadinessInput): void {
    this.safeRecord({
      schemaVersion: 1,
      policyVersion: 'unavailable',
      requestRefId: input.requestRefId,
      purpose: 'unavailable',
      confidenceBand: 'unavailable',
      selectedMode: 'communication',
      selectionSource: 'communication_fallback',
      workstreams: [],
      capabilityIds: [],
      trustedEvidenceCount: 0,
      workspaceStatus: 'not_requested',
      authorityLookupExpected: false,
      enforcementPosture: 'enforced',
      mismatches: ['shadow_profile_derivation_unavailable'],
      zeroGrant: 'unavailable',
      hardSafety: 'unavailable',
      finalEdgeEnforcement: 'unavailable',
      rollbackOwner: 'chat-gateway-compatibility',
      rollbackDisposition: 'disable-shadow-observer',
    });
  }

  private safeRecord(observation: PromptRunShadowModeObservation): void {
    try {
      this.dependencies.recorder.record(observation);
    } catch {
      // Shadow evidence must never change the effective legacy prompt path.
    }
  }
}

function validatedPolicyVersion(value: unknown): string {
  if (typeof value !== 'string' || !/^[a-z0-9][a-z0-9:._-]{0,159}$/i.test(value)) {
    throw new Error('Runtime owner policy version invalid');
  }
  return value;
}

function validatedOwnerSafety(shadow: {
  readonly execution: {
    readonly zeroGrant: unknown;
    readonly hardSafety: unknown;
    readonly finalEdgeEnforcement: unknown;
  };
  readonly capabilityDecision: { readonly zeroGrant: unknown };
  readonly zeroGrant: unknown;
  readonly hardSafety: unknown;
  readonly finalEdgeEnforcement: unknown;
}): {
  readonly zeroGrant: true;
  readonly hardSafety: 'preserved';
  readonly finalEdgeEnforcement: 'required';
} {
  if (
    shadow.zeroGrant !== true ||
    shadow.hardSafety !== 'preserved' ||
    shadow.finalEdgeEnforcement !== 'required' ||
    shadow.execution.zeroGrant !== true ||
    shadow.execution.hardSafety !== 'preserved' ||
    shadow.execution.finalEdgeEnforcement !== 'required' ||
    shadow.capabilityDecision.zeroGrant !== true
  ) {
    throw new Error('Runtime owner safety marker invalid');
  }
  return Object.freeze({
    zeroGrant: shadow.zeroGrant,
    hardSafety: shadow.hardSafety,
    finalEdgeEnforcement: shadow.finalEdgeEnforcement,
  });
}

function confidenceBand(confidence: number): PromptRunShadowConfidenceBand {
  if (!Number.isFinite(confidence)) return 'unavailable';
  if (confidence >= 0.8) return 'high';
  if (confidence >= 0.5) return 'medium';
  return 'low';
}

function validatedWorkstreams(
  input: readonly {
    readonly workstream: PromptRunShadowWorkstream;
    readonly evidenceRefs: readonly string[];
  }[],
): readonly PromptRunShadowWorkstream[] {
  if (input.some(item => !hasValueFreeRefs(item.evidenceRefs))) {
    throw new Error('shadow workstream evidence invalid');
  }
  return input.map(item => item.workstream);
}

function copiedCapabilityRequests(
  input: readonly PromptRunShadowCapabilityRequest[],
): readonly PromptRunShadowCapabilityRequest[] {
  return input.map(request => ({
    capabilityId: request.capabilityId,
    requirement: request.requirement,
    evidenceRefs: [...request.evidenceRefs],
  }));
}

function hasValueFreeRefs(refs: readonly string[]): boolean {
  return refs.length > 0 && refs.every(ref => /^[a-z0-9][a-z0-9:._-]{0,159}$/i.test(ref));
}

function shadowWorkspaceStatus(value: string): PromptRunShadowWorkspaceStatus {
  if (value === 'not_requested' || value === 'unavailable' || value === 'present_untrusted') {
    return value;
  }
  throw new Error('positive shadow workspace authority is forbidden');
}
