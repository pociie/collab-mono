import type {
  PromptRunRouteWorkflowCoordinationKind,
  PromptRunRouteWorkflowExpectation,
} from '../readiness/prompt-run-route-workflow-expectation.js';

export type PromptRunInterruptionProjectionKind =
  | 'approval_required'
  | 'missing_context'
  | 'coordination_required'
  | 'runtime_policy_interruption';

export type PromptRunInterruptionProjectionStatus =
  | 'clear'
  | 'waiting'
  | 'review_required';

export interface PromptRunRuntimeInterruptionEvidence {
  readonly policyRef: string;
  readonly summary: string;
  readonly rejectedReasons?: readonly string[];
  readonly resumeRefs?: readonly string[];
}

export interface PromptRunInterruptionProjectionItem {
  readonly kind: PromptRunInterruptionProjectionKind;
  readonly owner: 'conversation' | 'chat_gateway' | 'agent_runtime';
  readonly summary: string;
  readonly evidenceRefs: readonly string[];
  readonly resumeRefs: readonly string[];
}

export interface PromptRunInterruptionProjection {
  readonly requestRefId: string;
  readonly routeId: string;
  readonly status: PromptRunInterruptionProjectionStatus;
  readonly interruptions: readonly PromptRunInterruptionProjectionItem[];
  readonly findingCount: number;
  readonly source: 'gateway_internal_projection';
}

export function projectPromptRunInterruptionProjection(input: {
  readonly requestRefId: string;
  readonly routeWorkflowExpectation: PromptRunRouteWorkflowExpectation;
  readonly runtimeInterruptionEvidence?: readonly PromptRunRuntimeInterruptionEvidence[];
  readonly findings?: readonly string[];
}): PromptRunInterruptionProjection {
  const routeInterruptions = input.routeWorkflowExpectation.coordinationKinds
    .map((kind) => routeCoordinationInterruption(input.routeWorkflowExpectation, kind));
  const runtimeInterruptions = (input.runtimeInterruptionEvidence ?? [])
    .map(runtimePolicyInterruption);
  const interruptions = [...routeInterruptions, ...runtimeInterruptions];

  return {
    requestRefId: input.requestRefId,
    routeId: input.routeWorkflowExpectation.routeId,
    status: promptRunInterruptionStatus(interruptions),
    interruptions,
    findingCount: input.findings?.length ?? input.routeWorkflowExpectation.findings.length,
    source: 'gateway_internal_projection',
  };
}

function routeCoordinationInterruption(
  expectation: PromptRunRouteWorkflowExpectation,
  kind: PromptRunRouteWorkflowCoordinationKind,
): PromptRunInterruptionProjectionItem {
  const mapping = routeCoordinationKindMapping(kind);
  return {
    kind: mapping.kind,
    owner: 'conversation',
    summary: mapping.summary,
    evidenceRefs: [
      `route:${expectation.routeId}`,
      `request:${expectation.requestRefId}`,
      ...expectation.requiredEvidenceKinds,
    ],
    resumeRefs: expectation.outputContractKinds,
  };
}

function runtimePolicyInterruption(
  evidence: PromptRunRuntimeInterruptionEvidence,
): PromptRunInterruptionProjectionItem {
  return {
    kind: 'runtime_policy_interruption',
    owner: 'agent_runtime',
    summary: evidence.summary,
    evidenceRefs: [
      `policy:${evidence.policyRef}`,
      ...(evidence.rejectedReasons ?? []).map((reason) => `rejected:${reason}`),
    ],
    resumeRefs: [...(evidence.resumeRefs ?? [])],
  };
}

function routeCoordinationKindMapping(kind: PromptRunRouteWorkflowCoordinationKind): {
  readonly kind: PromptRunInterruptionProjectionKind;
  readonly summary: string;
} {
  if (kind === 'approval_required') {
    return {
      kind: 'approval_required',
      summary: 'Route requires approval before prompt-run execution continues.',
    };
  }
  if (kind === 'missing_context') {
    return {
      kind: 'missing_context',
      summary: 'Route requires explicit context before prompt-run execution continues.',
    };
  }
  return {
    kind: 'coordination_required',
    summary: 'Route requires coordination evidence before prompt-run execution continues.',
  };
}

function promptRunInterruptionStatus(
  interruptions: readonly PromptRunInterruptionProjectionItem[],
): PromptRunInterruptionProjectionStatus {
  if (interruptions.length === 0) {
    return 'clear';
  }
  return interruptions.some((interruption) =>
    interruption.kind === 'approval_required'
    || interruption.kind === 'missing_context'
    || interruption.kind === 'runtime_policy_interruption'
  )
    ? 'waiting'
    : 'review_required';
}
