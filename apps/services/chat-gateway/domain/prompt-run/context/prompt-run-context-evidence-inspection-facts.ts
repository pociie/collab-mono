import type {
  ContextInspectionLike,
  PromptRunContextEvidenceInspectionManifest,
  PromptRunContextEvidenceInspectionTrace,
  PromptRunMaterializedEvidenceInspectionDecision,
  RouteContractLike,
} from './prompt-run-context-evidence-inspection-types.js';
import {
  isPromptRunContextEvidenceCandidateKind,
} from './prompt-run-context-evidence-settings.js';

export function unique<T>(items: readonly T[]): readonly T[] {
  return [...new Set(items)];
}

export function traceDetail(trace: PromptRunContextEvidenceInspectionTrace): Record<string, unknown> | undefined {
  return trace.detail && typeof trace.detail === 'object'
    ? trace.detail as Record<string, unknown>
    : undefined;
}

export function routeContractFrom(trace: PromptRunContextEvidenceInspectionTrace): RouteContractLike | undefined {
  const detail = traceDetail(trace);
  const contract = detail?.routeContract;
  return contract && typeof contract === 'object' ? contract as RouteContractLike : undefined;
}

export function compactRouteContract(contract: RouteContractLike | undefined): unknown {
  if (!contract) return undefined;
  return {
    id: contract.id,
    routeKind: contract.routeKind,
    topology: contract.topology,
    selectedAgents: contract.selectedAgents ?? [],
    modelSelection: contract.modelSelection,
    toolPolicy: contract.toolPolicy,
    approvalPolicy: contract.approvalPolicy,
    contextPlan: contract.contextPlan,
    trace: contract.trace,
  };
}

export function inspectionFrom(trace: PromptRunContextEvidenceInspectionTrace): ContextInspectionLike | undefined {
  if (trace.type !== 'context_inspection') return undefined;
  const detail = traceDetail(trace);
  return detail ? detail as ContextInspectionLike : undefined;
}

export function kindFromInspectionFinding(finding: { code?: string; message?: string; refLabel?: string }): string {
  if (finding.code === 'edit_without_target_dir') return 'workspace_directory';
  if (finding.code === 'handoff_without_payload') return 'handoff';
  return finding.refLabel ?? finding.code ?? 'context';
}

export function loadedKindsFromManifests(manifests: readonly PromptRunContextEvidenceInspectionManifest[]): readonly string[] {
  return unique(manifests.flatMap(manifest => [
    ...(manifest.loadedContext ?? []).map(item => item.kind),
    manifest.handoffPackage ? 'handoff' : undefined,
    manifest.handoffPackage?.reloadPlan ? 'runtime_trace' : undefined,
  ].filter((item): item is string => Boolean(item))));
}

export function materializedEvidenceFromTraces(
  traces: readonly PromptRunContextEvidenceInspectionTrace[],
): readonly PromptRunMaterializedEvidenceInspectionDecision[] {
  return traces.flatMap(trace => {
    const detail = traceDetail(trace);
    if (detail?.kind !== 'context_evidence_materialized' || !Array.isArray(detail.decisions)) return [];
    return detail.decisions.flatMap((decision): PromptRunMaterializedEvidenceInspectionDecision[] => {
      if (!decision || typeof decision !== 'object') return [];
      const item = decision as Record<string, unknown>;
      if (
        typeof item.requirementKind !== 'string' ||
        !isPromptRunContextEvidenceCandidateKind(item.sourceKind) ||
        typeof item.label !== 'string' ||
        (item.status !== 'loaded' && item.status !== 'skipped')
      ) return [];
      return [{
        requirementKind: item.requirementKind,
        sourceKind: item.sourceKind,
        label: item.label,
        status: item.status,
        path: typeof item.path === 'string' ? item.path : undefined,
        sourceRef: typeof item.sourceRef === 'string' ? item.sourceRef : undefined,
      }];
    });
  });
}

export function eventSummary(traces: readonly PromptRunContextEvidenceInspectionTrace[]): Record<string, number> {
  return traces.reduce<Record<string, number>>((summary, trace) => {
    summary[trace.type] = (summary[trace.type] ?? 0) + 1;
    return summary;
  }, {});
}
