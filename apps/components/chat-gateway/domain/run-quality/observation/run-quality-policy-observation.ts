import type { WorkflowObservation } from '../snapshot/run-quality-runtime-snapshots.js';
import type {
  RunQualityObservedRun,
  RunQualityStatus,
  RunQualityTrace,
} from './run-quality-observation-types.js';
import {
  RunQualityRouteDecisionObservation,
} from './run-quality-route-decision-observation.js';
import {
  RunQualityRuntimeAssemblyObservation,
} from './run-quality-runtime-assembly-observation.js';

export function policyObservation(
  run: RunQualityObservedRun,
  traces: readonly RunQualityTrace[],
  status: RunQualityStatus,
): WorkflowObservation['policy'] {
	  const requiredApprovals = new Set<string>();
	  const blockedCapabilities = new Set<string>();
	  const resumeEvidenceRefs = new Set<string>();
	  const assemblyDecisions = RunQualityRuntimeAssemblyObservation.from(traces);
	  const routingDecision = RunQualityRouteDecisionObservation.from(traces);
	  let runtimeHookDispatches = 0;
	  let runtimeHookDurationMs = 0;
	  let validationEvidencePresent: boolean | undefined;
	  let fallbackRouteKind: string | undefined;
	  let repeatedStopFingerprint: string | undefined;
	  let budgetStopReason: string | undefined;
	  let reviewerDisagreementCount: number | undefined;
	  let requiredNextAction: string | undefined;
	  let rollbackNote: string | undefined;
	  if (status === 'waiting_approval') requiredApprovals.add('workspace.edit');
	  for (const trace of traces) {
	    const detail = trace.detail && typeof trace.detail === 'object'
	      ? trace.detail as {
	        requiredApprovals?: unknown;
	        blockedCapabilities?: unknown;
	        hookCount?: unknown;
	        durationMs?: unknown;
	        validationEvidencePresent?: unknown;
	        fallbackRouteKind?: unknown;
	        repeatedStopFingerprint?: unknown;
	        budgetStopReason?: unknown;
	        reviewerDisagreementCount?: unknown;
	        requiredNextAction?: unknown;
	        resumeEvidenceRefs?: unknown;
	        rollbackNote?: unknown;
	      }
	      : undefined;
	    if (typeof detail?.validationEvidencePresent === 'boolean') {
	      validationEvidencePresent = detail.validationEvidencePresent;
	    }
	    if (typeof detail?.fallbackRouteKind === 'string') {
	      fallbackRouteKind = detail.fallbackRouteKind;
	    }
	    if (typeof detail?.repeatedStopFingerprint === 'string') {
	      repeatedStopFingerprint = detail.repeatedStopFingerprint;
	    }
	    if (typeof detail?.budgetStopReason === 'string') {
	      budgetStopReason = detail.budgetStopReason;
	    }
	    if (typeof detail?.reviewerDisagreementCount === 'number') {
	      reviewerDisagreementCount = detail.reviewerDisagreementCount;
	    }
	    if (typeof detail?.requiredNextAction === 'string') {
	      requiredNextAction = detail.requiredNextAction;
	    }
	    if (typeof detail?.rollbackNote === 'string') {
	      rollbackNote = detail.rollbackNote;
	    }
	    if (Array.isArray(detail?.resumeEvidenceRefs)) {
	      for (const item of detail.resumeEvidenceRefs) {
	        if (typeof item === 'string') resumeEvidenceRefs.add(item);
	      }
	    }
	    if (trace.type !== 'guardrail') continue;
	    if (Array.isArray(detail?.requiredApprovals)) {
      for (const item of detail.requiredApprovals) {
        if (typeof item === 'string') requiredApprovals.add(item);
      }
    }
    if (Array.isArray(detail?.blockedCapabilities)) {
      for (const item of detail.blockedCapabilities) {
        if (typeof item === 'string') blockedCapabilities.add(item);
      }
    }
    if (typeof detail?.hookCount === 'number' && typeof detail.durationMs === 'number') {
      runtimeHookDispatches += detail.hookCount;
      runtimeHookDurationMs += detail.durationMs;
    }
  }
  const outputData = run.output?.data && typeof run.output.data === 'object'
    ? run.output.data as { approvalId?: unknown; gate?: unknown }
    : undefined;
  return {
    runtimeHookBlocks: traces.filter(trace => trace.type === 'guardrail' && trace.status === 'failed').length,
    runtimeHookWarnings: traces.filter(trace => trace.type === 'guardrail' && trace.status === 'running').length,
    approvalDecisionCount: (outputData?.approvalId ? 1 : 0) + (outputData?.gate ? 1 : 0),
    requiredApprovals: [...requiredApprovals],
    blockedCapabilities: [...blockedCapabilities],
    unresolvedSkillRefs: assemblyDecisions.unresolvedSkillRefs,
    riskyMcpApprovals: assemblyDecisions.riskyMcpApprovals,
    runtimeHookDispatches,
    runtimeHookDurationMs,
    routeKind: routingDecision.routeKind,
    routeTopology: routingDecision.routeTopology,
	    routeClassifier: routingDecision.routeClassifier,
	    selectedAgentCount: routingDecision.selectedAgentCount,
	    selectedAgentIds: routingDecision.selectedAgentIds,
	    routingPolicyAdjustmentCount: routingDecision.routingPolicyAdjustmentCount,
	    missingContextKindCount: routingDecision.missingContextKindCount,
	    routeGovernanceStatus: routingDecision.routeGovernanceStatus,
	    routeGovernanceAllowed: routingDecision.routeGovernanceAllowed,
	    blockedReason: routingDecision.blockedReason,
	    stopCondition: routingDecision.stopCondition,
	    requiredNextAction,
	    routeRequiredActions: routingDecision.requiredActions,
	    validationEvidencePresent,
	    fallbackRouteKind,
	    repeatedStopFingerprint,
	    budgetStopReason,
	    reviewerDisagreementCount,
	    resumeEvidenceRefs: resumeEvidenceRefs.size > 0 ? [...resumeEvidenceRefs] : undefined,
	    rollbackNote,
	    planningOnlySkillPackageRefs: routingDecision.planningOnlySkillPackageRefs,
	  };
	}
