import {
  DefaultRuntimeConfidencePreparer,
  DefaultRuntimeContextAssemblyPreparer,
  DefaultRuntimeContextBudgetReporter,
  DefaultRuntimeConfidenceManifestProjector,
  DefaultRuntimeDynamicWorkflowPreparer,
  DefaultRuntimeDynamicWorkflowRequestAssembler,
  DefaultRuntimeDynamicWorkflowReviewEscalationSourceProjector,
  DefaultRuntimeGuardrailPreparer,
  DefaultRuntimeInspectionPreparer,
  DefaultRuntimeInspectionLoadedContextProjector,
  DefaultRuntimeManifestSnapshotProjector,
  DefaultRuntimeManifestPreparer,
  createPrepareRuntimeExecutionUseCase,
  type PrepareRuntimeExecutionDependencies,
} from '../application/use-cases/prepare-runtime-execution-use-case.js';
import {
  DefaultRuntimeConfigurationPreparer,
  DefaultRuntimeConfigurationMaterialInputAssembler,
  DefaultRuntimeAccessPreparer,
  DefaultRuntimeGatePreparer,
  DefaultRuntimeGateMaterialInputAssembler,
  DefaultRuntimeGrantSourcePreparer,
  DefaultRuntimePreparationMaterialPlanInputAssembler,
  DefaultRuntimePreparationLifecyclePreparer,
} from '../application/runtime-preparation-lifecycle.js';
import {
  DefaultRuntimePreparationMaterialPreparation,
  DefaultRuntimePreparationFactory,
} from '../domain/runtime-preparation/index.js';
import {
  DefaultGateFactory,
  DefaultGateMaterialPreparation,
} from '../domain/decision-gate/index.js';
import {
  DefaultApprovalRequirementPreparation,
  DefaultBoundaryPreparation,
  DefaultCapabilityGrantPreparation,
  DefaultConfigurationFactory,
  DefaultConfigurationMaterialPreparation,
  DefaultContractPreparation,
} from '../domain/execution-configuration/index.js';
import {
  DynamicWorkflowReviewEscalationPolicy,
} from '../domain/workflow-declaration/index.js';
import {
  contextAssemblyCollaborators,
} from './context-assembly.js';
import {
  ContextAssemblyManifestProjector,
} from '../application/chat-runtime-assembly.js';
import {
  createRuntimePreparationTraceProjector,
} from '../application/runtime-preparation-trace-projector.js';
import {
  evaluateHandoffEvidenceGateUseCase,
} from './handoff-evidence-gate.js';
import {
  createInspectContextUseCase,
} from '../application/use-cases/inspect-context-use-case.js';
import {
  createEvaluateExecutionConfidenceUseCase,
} from '../application/use-cases/evaluate-execution-confidence-use-case.js';
import {
  createRuntimeTaskProfileDeriver,
} from '../application/runtime-task-profile-deriver.js';
import {
  dispatchRuntimePolicyHooks,
} from '../application/runtime-policy-hooks.js';
import {
  planDynamicWorkflowUseCase,
} from './dynamic-workflow-planning.js';
import {
  materializeDynamicWorkflowPlanUseCase,
} from './dynamic-workflow-materialization.js';
import type {
  PrepareRuntimeExecution,
} from '../application/ports/inbound/prepare-runtime-execution.js';
import type {
  OpenRuntimeRouteSession,
} from '../application/ports/inbound/open-runtime-route-session.js';
import type {
  CloseRuntimeRouteSession,
} from '../application/ports/inbound/close-runtime-route-session.js';
import {
  InMemoryRuntimeExecutionCompatibilityAuthority,
} from '../adapters/outbound/runtime-execution/in-memory-runtime-execution-compatibility-authority.js';
import {
  RuntimeExecutionCompatibilityPreflight,
} from '../application/runtime-execution-compatibility-preflight.js';
import {
  runtimeModelAdaptersForComposition,
  type RuntimeModelAdapterCollaborators,
  type RuntimeModelAdapters,
} from './runtime-model-adapters.js';

export interface RuntimeExecutionPreparationUseCases {
  readonly prepareRuntimeExecution: PrepareRuntimeExecution;
  readonly openRuntimeRouteSession: OpenRuntimeRouteSession;
  readonly closeRuntimeRouteSession: CloseRuntimeRouteSession;
  /** Shared adapters retain only the private preflight façade, never authority. */
  readonly runtimeModelAdapters: RuntimeModelAdapters;
}

export interface RuntimeExecutionPreparationOptions {
  readonly prepareRuntimeExecution?: Partial<PrepareRuntimeExecutionDependencies>;
  /**
   * Private composition collaborators for deterministic test fakes. They are
   * admitted through the composition-created preflight and cannot supply one.
   */
  readonly runtimeModelAdapterCollaborators?: RuntimeModelAdapterCollaborators;
}

export function createDefaultPrepareRuntimeExecutionDependencies(
  overrides: Partial<PrepareRuntimeExecutionDependencies> = {},
): PrepareRuntimeExecutionDependencies {
  const contextInspector = overrides.contextInspector ?? createInspectContextUseCase();
  const confidenceEvaluator = overrides.confidenceEvaluator ?? createEvaluateExecutionConfidenceUseCase();
  const evaluateHandoffEvidenceGate = evaluateHandoffEvidenceGateUseCase();
  const taskProfileDeriver = overrides.taskProfileDeriver ?? createRuntimeTaskProfileDeriver();
  const policyHookDispatcher = overrides.policyHookDispatcher ?? { dispatch: dispatchRuntimePolicyHooks };
  const dynamicWorkflowPlanner = overrides.dynamicWorkflowPlanner ?? planDynamicWorkflowUseCase();
  const dynamicWorkflowMaterializer = overrides.dynamicWorkflowMaterializer ?? materializeDynamicWorkflowPlanUseCase();
  const traceProjector = overrides.traceProjector ?? createRuntimePreparationTraceProjector({
    evaluateHandoffEvidenceGate,
  });
  const contextAssembly = contextAssemblyCollaborators();
  const assemblyPreparer = overrides.assemblyPreparer ?? new DefaultRuntimeContextAssemblyPreparer(
    contextAssembly.assemblyPlanBuilder,
    contextAssembly.handoffPackageMaterializer,
    new ContextAssemblyManifestProjector(),
    new DefaultRuntimeContextBudgetReporter(),
  );
  return {
    contextInspector,
    confidenceEvaluator,
    taskProfileDeriver,
    policyHookDispatcher,
    dynamicWorkflowPlanner,
    dynamicWorkflowMaterializer,
    traceProjector,
    assemblyPreparer,
    guardrailPreparer: overrides.guardrailPreparer ?? new DefaultRuntimeGuardrailPreparer(policyHookDispatcher),
    manifestPreparer: overrides.manifestPreparer ?? new DefaultRuntimeManifestPreparer(
      new DefaultRuntimeManifestSnapshotProjector(),
    ),
    inspectionPreparer: overrides.inspectionPreparer ?? new DefaultRuntimeInspectionPreparer(
      contextInspector,
      new DefaultRuntimeInspectionLoadedContextProjector(),
    ),
    confidencePreparer: overrides.confidencePreparer ?? new DefaultRuntimeConfidencePreparer(
      taskProfileDeriver,
      confidenceEvaluator,
      new DefaultRuntimeConfidenceManifestProjector(),
    ),
    dynamicWorkflowPreparer: overrides.dynamicWorkflowPreparer ?? new DefaultRuntimeDynamicWorkflowPreparer(
      dynamicWorkflowPlanner,
      dynamicWorkflowMaterializer,
      new DynamicWorkflowReviewEscalationPolicy(),
      new DefaultRuntimeDynamicWorkflowReviewEscalationSourceProjector(),
      new DefaultRuntimeDynamicWorkflowRequestAssembler(),
    ),
    runtimeAccessPreparer: overrides.runtimeAccessPreparer ?? new DefaultRuntimeAccessPreparer(),
    runtimePreparationPreparer: overrides.runtimePreparationPreparer ?? new DefaultRuntimePreparationLifecyclePreparer(
      new DefaultRuntimePreparationFactory(),
      new DefaultRuntimeConfigurationPreparer(
        new DefaultConfigurationFactory(),
        new DefaultConfigurationMaterialPreparation(
          new DefaultBoundaryPreparation(),
          new DefaultContractPreparation(),
          new DefaultCapabilityGrantPreparation(),
          new DefaultApprovalRequirementPreparation(),
        ),
        new DefaultRuntimeGrantSourcePreparer(),
        new DefaultRuntimeConfigurationMaterialInputAssembler(),
      ),
      new DefaultRuntimeGatePreparer(
        new DefaultGateFactory(),
        new DefaultGateMaterialPreparation(),
        new DefaultRuntimeGateMaterialInputAssembler(),
      ),
      new DefaultRuntimePreparationMaterialPreparation(),
      new DefaultRuntimePreparationMaterialPlanInputAssembler(),
    ),
  };
}

export function runtimeExecutionPreparationUseCases(
  options: RuntimeExecutionPreparationOptions = {},
): RuntimeExecutionPreparationUseCases {
  const compatibilityPreflight = new RuntimeExecutionCompatibilityPreflight(
    new InMemoryRuntimeExecutionCompatibilityAuthority(),
  );
  const prepareRuntimeExecution = createDefaultPrepareRuntimeExecutionDependencies(
    options.prepareRuntimeExecution,
  );
  const runtimePreparationPreparer = options.prepareRuntimeExecution?.runtimePreparationPreparer
    ?? new DefaultRuntimePreparationLifecyclePreparer(
      new DefaultRuntimePreparationFactory(),
      new DefaultRuntimeConfigurationPreparer(
        new DefaultConfigurationFactory(),
        new DefaultConfigurationMaterialPreparation(
          new DefaultBoundaryPreparation(),
          new DefaultContractPreparation(),
          new DefaultCapabilityGrantPreparation(),
          new DefaultApprovalRequirementPreparation(),
        ),
        new DefaultRuntimeGrantSourcePreparer(),
        new DefaultRuntimeConfigurationMaterialInputAssembler(),
      ),
      new DefaultRuntimeGatePreparer(
        new DefaultGateFactory(),
        new DefaultGateMaterialPreparation(),
        new DefaultRuntimeGateMaterialInputAssembler(),
      ),
      new DefaultRuntimePreparationMaterialPreparation(),
      new DefaultRuntimePreparationMaterialPlanInputAssembler(),
      compatibilityPreflight,
    );
  return {
    prepareRuntimeExecution: createPrepareRuntimeExecutionUseCase({
      ...prepareRuntimeExecution,
      runtimePreparationPreparer,
    }),
    openRuntimeRouteSession: compatibilityPreflight,
    closeRuntimeRouteSession: compatibilityPreflight,
    runtimeModelAdapters: runtimeModelAdaptersForComposition({
      ...options.runtimeModelAdapterCollaborators,
      compatibilityPreflight,
    }),
  };
}
