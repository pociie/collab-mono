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

export interface RuntimeExecutionPreparationUseCases {
  readonly prepareRuntimeExecution: PrepareRuntimeExecution;
}

export interface RuntimeExecutionPreparationOptions {
  readonly prepareRuntimeExecution?: Partial<PrepareRuntimeExecutionDependencies>;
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
  const prepareRuntimeExecution = createDefaultPrepareRuntimeExecutionDependencies(
    options.prepareRuntimeExecution,
  );
  return {
    prepareRuntimeExecution: createPrepareRuntimeExecutionUseCase(prepareRuntimeExecution),
  };
}
