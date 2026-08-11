import type { PlanRuntimeContextDisclosure } from '../application/ports/inbound/plan-runtime-context-disclosure.js';
import type { RuntimeCapabilityIndexDiscovery } from '../application/ports/outbound/runtime-capability-index-discovery.js';
import type { RuntimeDisclosureCandidateSelector } from '../application/ports/outbound/runtime-disclosure-candidate-selector.js';
import type { WorkflowAIClient } from '../application/ports/outbound/workflow-ai-client.js';
import { createPlanRuntimeContextDisclosureUseCase } from '../application/use-cases/plan-runtime-context-disclosure-use-case.js';
import {
  createModelRuntimeDisclosureCandidateSelector,
  type ModelRuntimeDisclosureCandidateSelectorOptions,
} from '../adapters/outbound/context-discovery/model-runtime-disclosure-candidate-selector.js';
import {
  createNodeRuntimeCapabilityIndexDiscovery,
  type NodeRuntimeCapabilityIndexDiscoveryOptions,
} from '../adapters/outbound/context-discovery/node-runtime-capability-index-discovery.js';
import { RuntimeDisclosureAdmissionPolicy } from '../domain/runtime-context-discovery/index.js';

export interface RuntimeContextDiscoveryUseCases {
  readonly planRuntimeContextDisclosure: PlanRuntimeContextDisclosure;
}

export interface RuntimeContextDiscoveryUseCasesInput {
  readonly structuredModelClient: Pick<WorkflowAIClient, 'generateStructured'>;
  readonly discovery?: RuntimeCapabilityIndexDiscovery;
  readonly selector?: RuntimeDisclosureCandidateSelector;
  readonly admissionPolicy?: RuntimeDisclosureAdmissionPolicy;
  readonly discoveryOptions?: NodeRuntimeCapabilityIndexDiscoveryOptions;
  readonly selectorOptions?: ModelRuntimeDisclosureCandidateSelectorOptions;
}

export function runtimeContextDiscoveryUseCases(
  input: RuntimeContextDiscoveryUseCasesInput,
): RuntimeContextDiscoveryUseCases {
  return {
    planRuntimeContextDisclosure: createPlanRuntimeContextDisclosureUseCase({
      discovery:
        input.discovery ?? createNodeRuntimeCapabilityIndexDiscovery(input.discoveryOptions),
      selector:
        input.selector ??
        createModelRuntimeDisclosureCandidateSelector(
          input.structuredModelClient,
          input.selectorOptions,
        ),
      admissionPolicy: input.admissionPolicy ?? new RuntimeDisclosureAdmissionPolicy(),
    }),
  };
}
