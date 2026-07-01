import type {
  ContextInspectionLike,
  PromptRunContextEvidenceCandidateKind,
  PromptRunContextEvidenceInspectionCoordination,
  PromptRunContextEvidenceInspectionInput,
  PromptRunContextEvidenceInspectionManifest,
  PromptRunContextEvidenceInspectionNegotiationSession,
  PromptRunContextEvidenceInspectionOrchestratorRun,
  PromptRunContextEvidenceInspectionSource,
  PromptRunContextEvidenceInspectionTrace,
  PromptRunContextEvidenceInspectionProjectionSnapshot,
  PromptRunContextEvidenceSettings,
  PromptRunContextRequirementProjection,
  PromptRunCoordinationContinuationProjection,
  PromptRunEvidenceCandidateProjection,
  PromptRunEvidenceResolutionProjection,
  PromptRunMaterializedEvidenceInspectionDecision,
  RouteContractLike,
} from './prompt-run-context-evidence-inspection-types.js';
import {
  coordinationContinuations,
  mergeCoordinations,
} from './prompt-run-coordination-continuation-projection.js';
import {
  compactRouteContract,
  eventSummary,
  inspectionFrom,
  kindFromInspectionFinding,
  loadedKindsFromManifests,
  materializedEvidenceFromTraces,
  routeContractFrom,
  traceDetail,
  unique,
} from './prompt-run-context-evidence-inspection-facts.js';
import {
  contextEvidenceSettingsFromTraces,
} from './prompt-run-context-evidence-settings.js';
import {
  actionsFor,
  candidatesFor,
  requirementFor,
  resolutionFor,
} from './prompt-run-context-evidence-resolution-projection.js';

export type {
  ContextInspectionLike,
  PromptRunContextEvidenceCandidateKind,
  PromptRunContextEvidenceInspectionCoordination,
  PromptRunContextEvidenceInspectionInput,
  PromptRunContextEvidenceInspectionManifest,
  PromptRunContextEvidenceInspectionNegotiationSession,
  PromptRunContextEvidenceInspectionOrchestratorRun,
  PromptRunContextEvidenceInspectionProjectionSnapshot,
  PromptRunContextEvidenceInspectionSource,
  PromptRunContextEvidenceInspectionStatus,
  PromptRunContextEvidenceInspectionTrace,
  PromptRunContextEvidenceSettings,
  PromptRunContextRequirementProjection,
  PromptRunCoordinationContinuationProjection,
  PromptRunEvidenceCandidateProjection,
  PromptRunEvidenceResolutionProjection,
  PromptRunMaterializedEvidenceInspectionDecision,
  RouteContractLike,
} from './prompt-run-context-evidence-inspection-types.js';

export function projectPromptRunContextEvidenceInspection(
  snapshot: PromptRunContextEvidenceInspectionInput,
): PromptRunContextEvidenceInspectionProjectionSnapshot {
  const traces = Object.values(snapshot.tracesByRunId).flat();
  const manifests = Object.values(snapshot.manifestsById);
  const settings = contextEvidenceSettingsFromTraces(traces);
  const contracts = traces.map(routeContractFrom).filter((contract): contract is RouteContractLike => Boolean(contract));
  const latestContract = contracts.at(-1);
  const inspectionReports = traces.map(inspectionFrom).filter((item): item is ContextInspectionLike => Boolean(item));
  const materializedEvidence = materializedEvidenceFromTraces(traces);
  const loadedKinds = unique([
    ...contracts.flatMap(contract => contract.contextPlan?.loadedKinds ?? []),
    ...loadedKindsFromManifests(manifests),
    ...materializedEvidence.filter(item => item.status === 'loaded').map(item => item.requirementKind),
  ]);
  const missingKinds = unique([
    ...contracts.flatMap(contract => contract.contextPlan?.missingKinds ?? []),
    ...inspectionReports.flatMap(report => report.missingContext?.map(kindFromInspectionFinding) ?? []),
  ]);
  const routeRequirements = unique(contracts.flatMap(contract => contract.contextPlan?.requiredKinds ?? []))
    .map(kind => requirementFor({
      kind,
      source: 'routing',
      requiredBy: 'orchestrator',
      reason: latestContract?.trace?.reasoning ?? `${kind} context is required by route contract.`,
      loadedKinds,
      missingKinds,
    }));
  const inspectionRequirements = unique(inspectionReports.flatMap(report => report.missingContext?.map(kindFromInspectionFinding) ?? []))
    .filter(kind => !routeRequirements.some(requirement => requirement.kind === kind))
    .map(kind => requirementFor({
      kind,
      source: 'inspection',
      requiredBy: 'quality_gate',
      reason: inspectionReports.flatMap(report => report.missingContext ?? [])
        .find(finding => kindFromInspectionFinding(finding) === kind)?.message ?? `${kind} context is missing.`,
      loadedKinds,
      missingKinds,
    }));
  const requirements = [...routeRequirements, ...inspectionRequirements];
  const coordinations = mergeCoordinations(snapshot);
  const candidates = requirements.flatMap(requirement => candidatesFor({
    requirement,
    manifests,
    traces,
    coordinations,
    settings,
    materializedEvidence,
  }));
  const resolutions = requirements.map(requirement => resolutionFor(
    requirement,
    candidates.filter(candidate => candidate.requirementId === requirement.id),
  ));
  const continuations = coordinationContinuations({ snapshot, traces });
  const summary: PromptRunContextEvidenceInspectionProjectionSnapshot['summary'] = {
    requirementCount: requirements.length,
    missingRequirementCount: requirements.filter(item => item.status === 'missing').length,
    partialRequirementCount: requirements.filter(item => item.status === 'partial').length,
    satisfiedRequirementCount: requirements.filter(item => item.status === 'satisfied').length,
    candidateCount: candidates.length,
    loadedCandidateCount: candidates.filter(item => item.materializationStatus === 'loaded').length,
    activeContextRequestCount: continuations.filter(item => item.kind === 'context_request' && item.status === 'open').length,
    staleNegotiationCount: continuations.filter(item => item.continuationStatus === 'failed').length,
    manifestSnapshotCount: manifests.length,
    runTraceEventCount: traces.length,
    contextRequestedCount: continuations.filter(item => item.kind === 'context_request').length,
  };
  const routingTrace = traces.find(trace => traceDetail(trace)?.routingContextSummary);
  return {
    schemaVersion: 1,
    generatedAt: snapshot.now,
    source: 'runtime_inspection',
    summary,
    routeContract: compactRouteContract(latestContract),
    routingContextSummary: routingTrace ? traceDetail(routingTrace)?.routingContextSummary : undefined,
    requirements,
    candidates,
    resolutions,
    coordinations: continuations,
    activeNegotiations: snapshot.activeNegotiationSessions,
    runtimeQuality: snapshot.quality,
    eventSummary: eventSummary(traces),
    actions: actionsFor({
      requirements,
      resolutions,
      coordinations: continuations,
      summary,
    }),
  };
}

export class PromptRunContextEvidenceInspectionProjection {
  static project(
    snapshot: PromptRunContextEvidenceInspectionInput,
  ): PromptRunContextEvidenceInspectionProjectionSnapshot {
    return projectPromptRunContextEvidenceInspection(snapshot);
  }
}
