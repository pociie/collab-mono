import type { WorkflowObservation } from '../snapshot/run-quality-runtime-snapshots.js';
import type {
  RunQualityObservedRun,
  RunQualityTrace,
} from './run-quality-observation-types.js';

function handoffPackageFromTrace(trace: RunQualityTrace): unknown {
  const detail = trace.detail;
  if (!detail || typeof detail !== 'object') return undefined;
  const maybe = detail as {
    handoffPackage?: unknown;
    package?: unknown;
    id?: unknown;
    initialContextRefs?: unknown;
  };
  if (maybe.handoffPackage || maybe.package) return maybe.handoffPackage ?? maybe.package;
  if (typeof maybe.id === 'string' && Array.isArray(maybe.initialContextRefs)) return detail;
  return undefined;
}

function numberFromTraceDetail(trace: RunQualityTrace, key: string): number {
  const detail = trace.detail;
  if (!detail || typeof detail !== 'object') return 0;
  const value = (detail as Record<string, unknown>)[key];
  return typeof value === 'number' ? value : 0;
}

export function contextObservation(
  run: RunQualityObservedRun,
  traces: readonly RunQualityTrace[],
): WorkflowObservation['context'] {
  const handoffPackages = traces
    .filter(trace => trace.type === 'handoff')
    .map(trace => handoffPackageFromTrace(trace))
    .filter((handoffPackage): handoffPackage is {
      initialContextRefs?: readonly { kind?: unknown }[];
      continuationStateId?: unknown;
      context?: {
        reusable?: readonly unknown[];
        neverPropagate?: readonly unknown[];
      };
      diagnosis?: {
        rejectedApproaches?: readonly unknown[];
      };
      revision?: unknown;
      status?: unknown;
    } => Boolean(handoffPackage));
  const handoffTraceCount = traces.filter(trace => trace.type === 'handoff').length;
  const handoffContextKinds = new Set<string>();
  for (const handoffPackage of handoffPackages) {
    for (const ref of handoffPackage.initialContextRefs ?? []) {
      if (typeof ref.kind === 'string') handoffContextKinds.add(ref.kind);
    }
  }
  const continuationTraceCount = traces.filter(trace => trace.type === 'continuation_loaded').length;
  const packageCreatedTraceCount = traces.filter(trace => trace.type === 'handoff_package_created').length;
  const filteredTraceRejectedCount = traces
    .filter(trace => trace.type === 'handoff_context_filtered')
    .reduce((sum, trace) => sum + numberFromTraceDetail(trace, 'removedRefs'), 0);
  const revisionTraceCount = traces.filter(trace => trace.type === 'handoff_revision_recorded').length;
  const packageStaleCount = handoffPackages.reduce((sum, pkg) => sum + (pkg.context?.neverPropagate?.length ?? 0), 0);
  const packageReusableCount = handoffPackages.reduce((sum, pkg) => sum + (pkg.context?.reusable?.length ?? 0), 0);
  const packageRejectedApproachCount = handoffPackages.reduce((sum, pkg) => sum + (pkg.diagnosis?.rejectedApproaches?.length ?? 0), 0);
  const packageRevisionCount = handoffPackages.filter(pkg => Boolean(pkg.revision)).length;
  const evidenceGateMissingCount = handoffPackages.filter(pkg => pkg.status !== 'ready').length +
    traces.filter(trace => (
      trace.type === 'guardrail' &&
      trace.status === 'failed' &&
      typeof trace.summary === 'string' &&
      trace.summary.includes('validateHandoffPackage')
    )).length;
  return {
    loadedContextCount: run.contextRefs.length,
    handoffPackageCount: handoffPackages.length,
    missingHandoffPackageCount: Math.max(0, handoffTraceCount - handoffPackages.length),
    continuationStateLoadedCount: Math.max(
      continuationTraceCount,
      handoffPackages.filter(pkg => typeof pkg.continuationStateId === 'string').length,
    ),
    handoffPackageCreatedCount: Math.max(packageCreatedTraceCount, handoffPackages.length),
    staleContextRejectedCount: Math.max(filteredTraceRejectedCount, packageStaleCount),
    reusedContextRefCount: packageReusableCount,
    rejectedApproachAvoidedCount: packageRejectedApproachCount,
    handoffRevisionCount: Math.max(revisionTraceCount, packageRevisionCount),
    evidenceGateMissingCount,
    operatorInterventionCount: traces.filter(trace => (
      trace.type === 'handoff' &&
      trace.status === 'running' &&
      typeof trace.summary === 'string' &&
      trace.summary.includes('negotiation')
    )).length,
    handoffContextKinds: [...handoffContextKinds],
    overBudgetWarnings: traces.filter(trace => (
      (trace.type === 'context_compaction' || trace.type === 'context_inspection') && trace.status === 'running'
    )).length,
  };
}
