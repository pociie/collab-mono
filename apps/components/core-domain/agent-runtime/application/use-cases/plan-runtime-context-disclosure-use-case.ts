import type { PlanRuntimeContextDisclosure } from '../ports/inbound/plan-runtime-context-disclosure.js';
import type { RuntimeCapabilityIndexDiscovery } from '../ports/outbound/runtime-capability-index-discovery.js';
import type { RuntimeDisclosureCandidateSelector } from '../ports/outbound/runtime-disclosure-candidate-selector.js';
import { RuntimeCapabilityIndex } from '../../domain/runtime-context-discovery/index.js';
import type { RuntimeDisclosureAdmissionPolicy } from '../../domain/runtime-context-discovery/index.js';

export interface PlanRuntimeContextDisclosureUseCaseDependencies {
  readonly discovery: RuntimeCapabilityIndexDiscovery;
  readonly selector: RuntimeDisclosureCandidateSelector;
  readonly admissionPolicy: RuntimeDisclosureAdmissionPolicy;
}

export function createPlanRuntimeContextDisclosureUseCase(
  dependencies: PlanRuntimeContextDisclosureUseCaseDependencies,
): PlanRuntimeContextDisclosure {
  return {
    async conduct(input) {
      const index = RuntimeCapabilityIndex.from(
        await dependencies.discovery.discover({
          workspaceRoot: input.workspaceRoot,
          requestRefId: input.requestRefId,
          sourceRevision: input.sourceRevision,
        }),
      );
      const indexSnapshot = index.snapshot();
      const recommendation = await dependencies.selector.recommend({
        requestRefId: input.requestRefId,
        requestSummary: input.requestSummary,
        index: indexSnapshot,
        budget: input.budget,
        currentUsage: input.currentUsage,
      });
      const admission = dependencies.admissionPolicy.admit({
        index,
        budget: input.budget,
        candidates: recommendation.candidates,
        currentUsage: input.currentUsage,
        previouslyDisclosed: input.previouslyDisclosed,
      });

      return {
        index: index.snapshot(),
        recommendation: {
          candidates: recommendation.candidates.map(candidate => ({
            ...candidate,
            evidenceRefs: [...candidate.evidenceRefs],
          })),
          selector: recommendation.selector,
          authorityEffect: 'none',
        },
        admission: admission.snapshot(),
        source: 'report_only',
        authorityEffect: 'none',
      };
    },
  };
}
