import type {
  PromptRunContextEvidenceCandidateKind,
  PromptRunContextEvidenceInspectionCoordination,
  PromptRunContextEvidenceInspectionManifest,
  PromptRunContextEvidenceInspectionProjectionSnapshot,
  PromptRunContextEvidenceInspectionTrace,
  PromptRunContextEvidenceSettings,
  PromptRunContextRequirementProjection,
  PromptRunCoordinationContinuationProjection,
  PromptRunEvidenceCandidateProjection,
  PromptRunEvidenceResolutionProjection,
  PromptRunMaterializedEvidenceInspectionDecision,
} from './prompt-run-context-evidence-inspection-types.js';

export function requirementFor(input: {
  kind: string;
  source: PromptRunContextRequirementProjection['source'];
  requiredBy: PromptRunContextRequirementProjection['requiredBy'];
  reason: string;
  loadedKinds: readonly string[];
  missingKinds: readonly string[];
}): PromptRunContextRequirementProjection {
  const loaded = input.loadedKinds.includes(input.kind);
  const missing = input.missingKinds.includes(input.kind);
  return {
    id: `requirement-${input.kind}`,
    kind: input.kind,
    source: input.source,
    requiredBy: input.requiredBy,
    reason: input.reason,
    status: loaded ? 'satisfied' : missing ? 'missing' : 'partial',
  };
}

function candidateConfidence(kind: string, candidateKind: PromptRunContextEvidenceCandidateKind): number {
  if (candidateKind === 'runtime_manifest' || candidateKind === 'runtime_inspection') return 0.9;
  if (candidateKind === 'trace_event' || candidateKind === 'coordination_response') return 0.86;
  if (candidateKind === 'metric_report') return 0.84;
  if (kind === 'plan' && candidateKind === 'workspace_directory') return 0.82;
  return 0.72;
}

export function candidatesFor(input: {
  requirement: PromptRunContextRequirementProjection;
  manifests: readonly PromptRunContextEvidenceInspectionManifest[];
  traces: readonly PromptRunContextEvidenceInspectionTrace[];
  coordinations: readonly PromptRunContextEvidenceInspectionCoordination[];
  settings: PromptRunContextEvidenceSettings;
  materializedEvidence: readonly PromptRunMaterializedEvidenceInspectionDecision[];
}): readonly PromptRunEvidenceCandidateProjection[] {
  const configured = input.settings[input.requirement.kind] ?? [];
  const loadedContextCandidates = input.manifests.flatMap(manifest => (manifest.loadedContext ?? [])
    .filter(item => item.kind === input.requirement.kind)
    .map((item, index) => ({
      kind: 'runtime_manifest' as const,
      label: item.label,
      path: item.path,
      sourceRef: manifest.id,
      index,
    })));
  const traceCandidates = input.traces
    .filter(trace => (
      trace.type === 'context_resolved' ||
      trace.type === 'context_inspection' ||
      trace.type === 'context_sufficiency' ||
      trace.type === 'handoff_reload_requested'
    ))
    .slice(-3)
    .map(trace => ({
      kind: 'trace_event' as const,
      label: `${trace.type}: ${trace.summary.slice(0, 80)}`,
      sourceRef: trace.id,
    }));
  const responseCandidates = input.coordinations
    .filter(coordination => coordination.responses.length > 0)
    .map(coordination => ({
      kind: 'coordination_response' as const,
      label: `${coordination.title} response`,
      sourceRef: coordination.id,
    }));
  return [
    ...configured,
    ...loadedContextCandidates,
    ...traceCandidates,
    ...responseCandidates,
  ].map((item, index) => {
    const loaded = (item.kind === 'runtime_manifest' && input.requirement.status === 'satisfied') ||
      input.materializedEvidence.some(decision => (
        decision.status === 'loaded' &&
        decision.requirementKind === input.requirement.kind &&
        decision.sourceKind === item.kind &&
        (decision.label === item.label ||
          ('path' in item && Boolean(item.path) && decision.path === item.path) ||
          ('sourceRef' in item && Boolean(item.sourceRef) && decision.sourceRef === item.sourceRef))
      ));
    return {
      id: `candidate-${input.requirement.kind}-${index}`,
      requirementId: input.requirement.id,
      kind: item.kind,
      label: item.label,
      path: 'path' in item ? item.path : undefined,
      sourceRef: 'sourceRef' in item ? item.sourceRef ?? ('collection' in item ? item.collection : undefined) : undefined,
      confidence: 'confidence' in item && typeof item.confidence === 'number'
        ? item.confidence
        : candidateConfidence(input.requirement.kind, item.kind),
      policyStatus: 'policyStatus' in item && item.policyStatus ? item.policyStatus : 'allowed',
      budgetStatus: 'budgetStatus' in item && item.budgetStatus ? item.budgetStatus : 'within_budget',
      materializationStatus: loaded ? 'loaded' : 'candidate',
      reason: loaded
        ? `${input.requirement.kind} evidence is materialized in the active run.`
        : `${input.requirement.kind} evidence can be supplied by ${item.label}.`,
    };
  });
}

export function resolutionFor(
  requirement: PromptRunContextRequirementProjection,
  candidates: readonly PromptRunEvidenceCandidateProjection[],
): PromptRunEvidenceResolutionProjection {
  const selectedCandidateIds = candidates.map(candidate => candidate.id);
  const loadedContextIds = candidates
    .filter(candidate => candidate.materializationStatus === 'loaded')
    .map(candidate => candidate.id);
  if (requirement.status === 'satisfied') {
    return {
      requirementId: requirement.id,
      selectedCandidateIds,
      loadedContextIds,
      nextAction: 'continue',
    };
  }
  if (candidates.length === 0) {
    return {
      requirementId: requirement.id,
      selectedCandidateIds,
      loadedContextIds,
      unresolvedReason: `${requirement.kind} context is required but no resolver candidate is configured.`,
      nextAction: 'update_workspace_setting',
    };
  }
  return {
    requirementId: requirement.id,
    selectedCandidateIds,
    loadedContextIds,
    unresolvedReason: `${requirement.kind} context is required but not materialized in the active run.`,
    nextAction: 'ask_user_to_choose',
  };
}

function actionLabel(action: PromptRunEvidenceResolutionProjection['nextAction']): string {
  if (action === 'continue') return 'Continue with the loaded context.';
  if (action === 'ask_user_to_attach') return 'Ask the user to attach the missing evidence.';
  if (action === 'ask_user_to_choose') return 'Choose one of the available evidence candidates.';
  if (action === 'request_permission') return 'Request permission before loading this evidence.';
  if (action === 'update_workspace_setting') return 'Add a workspace contextEvidence resolver.';
  return 'Stop until the evidence requirement is resolved.';
}

export function actionsFor(input: {
  requirements: readonly PromptRunContextRequirementProjection[];
  resolutions: readonly PromptRunEvidenceResolutionProjection[];
  coordinations: readonly PromptRunCoordinationContinuationProjection[];
  summary: PromptRunContextEvidenceInspectionProjectionSnapshot['summary'];
}): PromptRunContextEvidenceInspectionProjectionSnapshot['actions'] {
  const actions: Array<PromptRunContextEvidenceInspectionProjectionSnapshot['actions'][number]> = [];
  for (const requirement of input.requirements.filter(item => item.status !== 'satisfied')) {
    const resolution = input.resolutions.find(item => item.requirementId === requirement.id);
    actions.push({
      id: `context-${requirement.kind}`,
      priority: requirement.status === 'missing' ? 'now' : 'next',
      source: 'Context',
      title: `${requirement.kind} evidence ${requirement.status}`,
      detail: resolution?.unresolvedReason ?? requirement.reason,
      action: actionLabel(resolution?.nextAction ?? 'update_workspace_setting'),
    });
  }
  for (const coordination of input.coordinations.filter(item => item.continuationStatus === 'failed')) {
    actions.push({
      id: `coordination-${coordination.id}`,
      priority: 'now',
      source: 'Coordination',
      title: 'Coordination response did not continue run',
      detail: coordination.unresolvedReason ?? coordination.lastResponseSummary ?? coordination.id,
      action: 'Record the response as continuation evidence and rerun context sufficiency.',
    });
  }
  if (input.summary.manifestSnapshotCount === 0) {
    actions.push({
      id: 'trace-manifest-missing',
      priority: 'now',
      source: 'Trace',
      title: 'Runtime manifest snapshot missing',
      detail: 'No runtime manifest snapshot is visible in the current inspection projection.',
      action: 'Run a prompt path that prepares runtime execution or inspect manifest recording.',
    });
  }
  return actions;
}
