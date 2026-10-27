import {
  RuntimeContextBudgetMaterial,
  RuntimeLoadedContextMaterial,
} from '../../domain/context-package/index.js';
import type {
  ContextAssemblyHandoffPackageMaterializer,
  ContextAssemblyPlanBuilder,
  CreateContextAssemblyPlanInput,
} from '../chat-runtime-assembly.js';
import { createChatRuntimeManifestSnapshot } from '../chat-runtime-manifest.js';
import {
  ExecutionConfidenceOutcome,
  RuntimeConfidenceRuntimeManifest,
  RuntimeConfidencePreparationRequest,
  WorkflowKnowledgeEvidenceSet,
} from '../../domain/confidence/index.js';
import {
  GateGuardrailMaterial,
} from '../../domain/decision-gate/index.js';
import {
  HandoffPackageStartRequirement,
} from '../../domain/handoff/index.js';
import {
  DynamicWorkflowPreparationMaterial,
  DynamicWorkflowReviewEscalationMaterial,
  type DynamicWorkflowReviewEscalationDecision,
  type DynamicWorkflowReviewEscalationSource,
} from '../../domain/workflow-declaration/index.js';
import type {
  RuntimePreparation,
} from '../../domain/runtime-preparation/index.js';
import type {
  RuntimePolicyHookDispatch,
  RuntimePolicyHookDispatchInput,
} from '../runtime-policy-hooks.js';
import type {
  RuntimeTaskProfileDeriver,
} from '../runtime-task-profile-deriver.js';
import type {
  PrepareRuntimeExecution,
  RuntimeExecutionPreparation,
  RuntimeExecutionPreparationInput,
  RuntimePreparationTraceItem,
} from '../ports/inbound/prepare-runtime-execution.js';
import type {
  AgentCapabilityCard,
  DynamicWorkflowPlan,
  MaterializeDynamicWorkflowPlan,
  MaterializedDynamicWorkflowPlan,
  PlanDynamicWorkflow,
} from '../ports/inbound/plan-dynamic-workflow.js';
import type {
  InspectContext,
  InspectContextInput,
} from '../ports/inbound/inspect-context.js';
import type {
  EvaluateExecutionConfidence,
  EvaluateExecutionConfidenceInput,
} from '../ports/inbound/evaluate-execution-confidence.js';

export interface RuntimePolicyHookDispatcher {
  dispatch(input: RuntimePolicyHookDispatchInput): RuntimePolicyHookDispatch;
}

export interface RuntimePreparationTraceProjector {
  project(input: RuntimeExecutionPreparation): readonly RuntimePreparationTraceItem[];
}

export interface RuntimeExecutionPreparationResultAssemblyInput {
  readonly request: RuntimeExecutionPreparationInput;
  readonly runtimeAccess: RuntimeExecutionPreparation['runtimeAccess'];
  readonly assembly: RuntimeAssemblyPreparation;
  readonly manifest: RuntimeExecutionPreparation['manifest'];
  readonly guardrails: RuntimeGuardrailPreparation;
  readonly inspection: RuntimeExecutionPreparation['inspection'];
  readonly confidence: RuntimeConfidencePreparation;
  readonly dynamicWorkflow: RuntimeDynamicWorkflowPreparation;
  readonly runtimePreparation: RuntimePreparation;
}

export interface RuntimeExecutionPreparationResultAssembler {
  assemble(input: RuntimeExecutionPreparationResultAssemblyInput): RuntimeExecutionPreparation;
}

export interface RuntimeAssemblyPreparation {
  readonly assemblyPlan: RuntimeExecutionPreparation['assemblyPlan'];
  readonly assembly: RuntimeExecutionPreparation['assembly'];
  readonly budgetReport: RuntimeExecutionPreparation['budgetReport'];
  readonly handoffPackage?: RuntimeExecutionPreparation['handoffPackage'];
}

export interface RuntimeContextAssemblyPreparationResultAssembly {
  assemble(input: {
    readonly budgetReport: RuntimeExecutionPreparation['budgetReport'];
    readonly assemblyPlan: RuntimeExecutionPreparation['assemblyPlan'];
    readonly assembly: RuntimeExecutionPreparation['assembly'];
    readonly handoffPackage?: RuntimeExecutionPreparation['handoffPackage'];
  }): RuntimeAssemblyPreparation;
}

export class DefaultRuntimeContextAssemblyPreparationResultAssembler
implements RuntimeContextAssemblyPreparationResultAssembly {
  assemble(input: {
    readonly budgetReport: RuntimeExecutionPreparation['budgetReport'];
    readonly assemblyPlan: RuntimeExecutionPreparation['assemblyPlan'];
    readonly assembly: RuntimeExecutionPreparation['assembly'];
    readonly handoffPackage?: RuntimeExecutionPreparation['handoffPackage'];
  }): RuntimeAssemblyPreparation {
    return {
      budgetReport: input.budgetReport,
      assemblyPlan: input.assemblyPlan,
      assembly: input.assembly,
      handoffPackage: input.handoffPackage,
    };
  }
}

export interface RuntimeAssemblyManifestProjector {
  project(plan: RuntimeExecutionPreparation['assemblyPlan']): RuntimeExecutionPreparation['assembly'];
}

export interface RuntimeContextAssemblyPreparer {
  prepare(input: RuntimeExecutionPreparationInput): RuntimeAssemblyPreparation;
}

export interface RuntimeContextBudgetReporter {
  report(input: RuntimeExecutionPreparationInput): RuntimeExecutionPreparation['budgetReport'];
}

export class DefaultRuntimeContextBudgetReporter implements RuntimeContextBudgetReporter {
  report(input: RuntimeExecutionPreparationInput): RuntimeExecutionPreparation['budgetReport'] {
    return RuntimeContextBudgetMaterial.fromRuntimeContext({
      contextRefs: input.contextRefs,
      agentInstructions: input.agent?.instructions,
    }).budgetReport();
  }
}

export interface RuntimeContextAssemblyInputAssembly {
  assemble(input: {
    readonly request: RuntimeExecutionPreparationInput;
    readonly budgetReport: RuntimeExecutionPreparation['budgetReport'];
  }): CreateContextAssemblyPlanInput;
}

export class DefaultRuntimeContextAssemblyInputAssembler implements RuntimeContextAssemblyInputAssembly {
  assemble(input: {
    readonly request: RuntimeExecutionPreparationInput;
    readonly budgetReport: RuntimeExecutionPreparation['budgetReport'];
  }): CreateContextAssemblyPlanInput {
    return RuntimeContextAssemblyInputMaterial.from(input).assemblyInput();
  }
}

export interface RuntimeGuardrailPreparation {
  readonly guardrails: RuntimeExecutionPreparation['guardrails'];
  readonly hookDispatchSummaries: RuntimeExecutionPreparation['hookDispatchSummaries'];
  readonly blockingGuardrail?: RuntimeExecutionPreparation['blockingGuardrail'];
}

export interface RuntimeGuardrailPreparer {
  prepare(input: {
    readonly assembly: RuntimeAssemblyPreparation;
  }): RuntimeGuardrailPreparation;
}

export interface RuntimeGuardrailPreparationResultAssembly {
  assemble(input: {
    readonly dispatch: RuntimePolicyHookDispatch;
  }): RuntimeGuardrailPreparation;
}

export class DefaultRuntimeGuardrailPreparationResultAssembler
implements RuntimeGuardrailPreparationResultAssembly {
  assemble(input: {
    readonly dispatch: RuntimePolicyHookDispatch;
  }): RuntimeGuardrailPreparation {
    const guardrails = input.dispatch.hookResults;
    return {
      guardrails,
      hookDispatchSummaries: [input.dispatch.summary],
      blockingGuardrail: GateGuardrailMaterial.firstBlockingSource(guardrails),
    };
  }
}

export interface RuntimeGuardrailDispatchInputAssembly {
  assemble(input: {
    readonly assembly: RuntimeAssemblyPreparation;
  }): RuntimePolicyHookDispatchInput;
}

export class DefaultRuntimeGuardrailDispatchInputAssembler implements RuntimeGuardrailDispatchInputAssembly {
  assemble(input: {
    readonly assembly: RuntimeAssemblyPreparation;
  }): RuntimePolicyHookDispatchInput {
    return RuntimeGuardrailDispatchMaterial.from(input).dispatchInput();
  }
}

export interface RuntimeManifestPreparer {
  prepare(input: {
    readonly request: RuntimeExecutionPreparationInput;
    readonly assembly: RuntimeAssemblyPreparation;
  }): RuntimeExecutionPreparation['manifest'];
}

export interface RuntimeManifestSnapshotProjector {
  project(input: Parameters<typeof createChatRuntimeManifestSnapshot>[0]): RuntimeExecutionPreparation['manifest'];
}

export class DefaultRuntimeManifestSnapshotProjector implements RuntimeManifestSnapshotProjector {
  project(input: Parameters<typeof createChatRuntimeManifestSnapshot>[0]): RuntimeExecutionPreparation['manifest'] {
    return createChatRuntimeManifestSnapshot(input);
  }
}

export interface RuntimeManifestInputAssembly {
  assemble(input: {
    readonly request: RuntimeExecutionPreparationInput;
    readonly assembly: RuntimeAssemblyPreparation;
  }): Parameters<typeof createChatRuntimeManifestSnapshot>[0];
}

export class DefaultRuntimeManifestInputAssembler implements RuntimeManifestInputAssembly {
  assemble(input: {
    readonly request: RuntimeExecutionPreparationInput;
    readonly assembly: RuntimeAssemblyPreparation;
  }): Parameters<typeof createChatRuntimeManifestSnapshot>[0] {
    return RuntimeManifestInputMaterial.from(input).manifestInput();
  }
}

export interface RuntimeInspectionPreparer {
  prepare(input: {
    readonly request: RuntimeExecutionPreparationInput;
    readonly assembly: RuntimeAssemblyPreparation;
    readonly manifest: RuntimeExecutionPreparation['manifest'];
  }): RuntimeExecutionPreparation['inspection'];
}

export interface RuntimeInspectionLoadedContextProjector {
  project(input: {
    readonly manifest: RuntimeExecutionPreparation['manifest'];
  }): InspectContextInput['loadedContext'];
}

export class DefaultRuntimeInspectionLoadedContextProjector implements RuntimeInspectionLoadedContextProjector {
  project(input: {
    readonly manifest: RuntimeExecutionPreparation['manifest'];
  }): InspectContextInput['loadedContext'] {
    return RuntimeLoadedContextMaterial.from({
      loadedContext: input.manifest.loadedContext,
    }).inspectionLoadedItems();
  }
}

export interface RuntimeContextInspectionRequestAssembly {
  assemble(input: {
    readonly request: RuntimeExecutionPreparationInput;
    readonly assembly: RuntimeAssemblyPreparation;
    readonly manifest: RuntimeExecutionPreparation['manifest'];
    readonly loadedContext: InspectContextInput['loadedContext'];
  }): InspectContextInput;
}

export class DefaultRuntimeContextInspectionRequestAssembler
implements RuntimeContextInspectionRequestAssembly {
  assemble(input: {
    readonly request: RuntimeExecutionPreparationInput;
    readonly assembly: RuntimeAssemblyPreparation;
    readonly manifest: RuntimeExecutionPreparation['manifest'];
    readonly loadedContext: InspectContextInput['loadedContext'];
  }): InspectContextInput {
    return RuntimeContextInspectionRequestMaterial.from(input).inspectionInput();
  }
}

export interface RuntimeConfidencePreparation {
  readonly lowConfidenceAction?: RuntimeExecutionPreparation['lowConfidenceAction'];
  readonly verificationSignals?: {
    readonly hasDiff?: boolean;
    readonly hasReviewCriteria?: boolean;
  };
  readonly primaryAgentCandidate?: Parameters<PlanDynamicWorkflow['conduct']>[0]['primaryAgent'];
  readonly runtimeTaskProfile: Parameters<PlanDynamicWorkflow['conduct']>[0]['runtimeTaskProfile'];
  readonly confidence: RuntimeExecutionPreparation['confidence'];
}

export interface RuntimeConfidencePreparationResultAssembly {
  assemble(input: {
    readonly lowConfidenceAction?: RuntimeExecutionPreparation['lowConfidenceAction'];
    readonly verificationSignals: RuntimeConfidencePreparation['verificationSignals'];
    readonly primaryAgentCandidate: RuntimeConfidencePreparation['primaryAgentCandidate'];
    readonly runtimeTaskProfile: RuntimeConfidencePreparation['runtimeTaskProfile'];
    readonly confidence: RuntimeConfidencePreparation['confidence'];
  }): RuntimeConfidencePreparation;
}

export class DefaultRuntimeConfidencePreparationResultAssembler
implements RuntimeConfidencePreparationResultAssembly {
  assemble(input: {
    readonly lowConfidenceAction?: RuntimeExecutionPreparation['lowConfidenceAction'];
    readonly verificationSignals: RuntimeConfidencePreparation['verificationSignals'];
    readonly primaryAgentCandidate: RuntimeConfidencePreparation['primaryAgentCandidate'];
    readonly runtimeTaskProfile: RuntimeConfidencePreparation['runtimeTaskProfile'];
    readonly confidence: RuntimeConfidencePreparation['confidence'];
  }): RuntimeConfidencePreparation {
    return {
      lowConfidenceAction: input.lowConfidenceAction,
      verificationSignals: input.verificationSignals,
      primaryAgentCandidate: input.primaryAgentCandidate,
      runtimeTaskProfile: input.runtimeTaskProfile,
      confidence: input.confidence,
    };
  }
}

export interface RuntimeConfidencePreparer {
  prepare(input: {
    readonly request: RuntimeExecutionPreparationInput;
    readonly assembly: RuntimeAssemblyPreparation;
    readonly manifest: RuntimeExecutionPreparation['manifest'];
    readonly inspection: RuntimeExecutionPreparation['inspection'];
  }): RuntimeConfidencePreparation;
}

export interface RuntimeConfidenceManifestProjector {
  project(input: {
    readonly request: RuntimeExecutionPreparationInput;
    readonly manifest: RuntimeExecutionPreparation['manifest'];
  }): EvaluateExecutionConfidenceInput['runtimeManifest'];
}

export class DefaultRuntimeConfidenceManifestProjector implements RuntimeConfidenceManifestProjector {
  project(input: {
    readonly request: RuntimeExecutionPreparationInput;
    readonly manifest: RuntimeExecutionPreparation['manifest'];
  }): EvaluateExecutionConfidenceInput['runtimeManifest'] {
    const loadedContextMaterial = RuntimeLoadedContextMaterial.from({
      loadedContext: input.manifest.loadedContext,
    });
    return RuntimeConfidenceRuntimeManifest.from({
      provider: input.request.providerId,
      model: input.request.model,
      workspacePath: input.request.workspacePath,
      loadedContext: loadedContextMaterial.confidenceInventory(),
    }).evaluationManifest();
  }
}

export interface RuntimeConfidenceEvaluationRequestAssembly {
  assemble(input: {
    readonly request: RuntimeExecutionPreparationInput;
    readonly runtimeManifest: EvaluateExecutionConfidenceInput['runtimeManifest'];
    readonly inspection: RuntimeExecutionPreparation['inspection'];
    readonly confidenceRequest: RuntimeConfidencePreparationRequest;
    readonly runtimeTaskProfile: RuntimeConfidencePreparation['runtimeTaskProfile'];
    readonly verificationSignals: RuntimeConfidencePreparation['verificationSignals'];
  }): EvaluateExecutionConfidenceInput;
}

export class DefaultRuntimeConfidenceEvaluationRequestAssembler
implements RuntimeConfidenceEvaluationRequestAssembly {
  assemble(input: {
    readonly request: RuntimeExecutionPreparationInput;
    readonly runtimeManifest: EvaluateExecutionConfidenceInput['runtimeManifest'];
    readonly inspection: RuntimeExecutionPreparation['inspection'];
    readonly confidenceRequest: RuntimeConfidencePreparationRequest;
    readonly runtimeTaskProfile: RuntimeConfidencePreparation['runtimeTaskProfile'];
    readonly verificationSignals: RuntimeConfidencePreparation['verificationSignals'];
  }): EvaluateExecutionConfidenceInput {
    return RuntimeConfidenceEvaluationRequestMaterial.from(input).evaluationInput();
  }
}

export interface RuntimeDynamicWorkflowPreparation {
  readonly capabilityCards: readonly AgentCapabilityCard[];
  readonly dynamicWorkflowPlan?: DynamicWorkflowPlan;
  readonly dynamicWorkflow?: MaterializedDynamicWorkflowPlan;
}

export interface RuntimeDynamicWorkflowPreparationResultAssembly {
  assemble(input: {
    readonly capabilityCards: readonly AgentCapabilityCard[];
    readonly dynamicWorkflowPlan?: DynamicWorkflowPlan;
    readonly dynamicWorkflow?: MaterializedDynamicWorkflowPlan;
  }): RuntimeDynamicWorkflowPreparation;
}

export class DefaultRuntimeDynamicWorkflowPreparationResultAssembler
implements RuntimeDynamicWorkflowPreparationResultAssembly {
  assemble(input: {
    readonly capabilityCards: readonly AgentCapabilityCard[];
    readonly dynamicWorkflowPlan?: DynamicWorkflowPlan;
    readonly dynamicWorkflow?: MaterializedDynamicWorkflowPlan;
  }): RuntimeDynamicWorkflowPreparation {
    return {
      capabilityCards: [...input.capabilityCards],
      dynamicWorkflowPlan: input.dynamicWorkflowPlan,
      dynamicWorkflow: input.dynamicWorkflow,
    };
  }
}

export interface RuntimeDynamicWorkflowReviewEscalation {
  decisionFor(input: DynamicWorkflowReviewEscalationSource): DynamicWorkflowReviewEscalationDecision;
}

export interface RuntimeDynamicWorkflowPreparationMaterialAssembly {
  assemble(input: {
    readonly request: RuntimeExecutionPreparationInput;
  }): DynamicWorkflowPreparationMaterial;
}

export class DefaultRuntimeDynamicWorkflowPreparationMaterialAssembler
implements RuntimeDynamicWorkflowPreparationMaterialAssembly {
  assemble(input: {
    readonly request: RuntimeExecutionPreparationInput;
  }): DynamicWorkflowPreparationMaterial {
    return DynamicWorkflowPreparationMaterial.from({
      sourceId: input.request.id,
      agentCandidates: input.request.agentCandidates,
    });
  }
}

export interface RuntimeDynamicWorkflowReviewEscalationSourceProjection {
  project(input: {
    readonly guardrails: RuntimeGuardrailPreparation;
    readonly confidence: RuntimeConfidencePreparation;
  }): DynamicWorkflowReviewEscalationSource;
}

export class DefaultRuntimeDynamicWorkflowReviewEscalationSourceProjector
implements RuntimeDynamicWorkflowReviewEscalationSourceProjection {
  project(input: {
    readonly guardrails: RuntimeGuardrailPreparation;
    readonly confidence: RuntimeConfidencePreparation;
  }): DynamicWorkflowReviewEscalationSource {
    return DynamicWorkflowReviewEscalationMaterial.from({
      guardrail: GateGuardrailMaterial.from(input.guardrails.blockingGuardrail),
      confidence: ExecutionConfidenceOutcome.from(input.confidence.confidence),
      lowConfidenceAction: input.confidence.lowConfidenceAction,
    }).escalationSource();
  }
}

export interface RuntimeDynamicWorkflowRequestAssembly {
  assemble(input: {
    readonly request: RuntimeExecutionPreparationInput;
    readonly assembly: RuntimeAssemblyPreparation;
    readonly confidence: RuntimeConfidencePreparation;
    readonly inspection: RuntimeExecutionPreparation['inspection'];
    readonly preparation: DynamicWorkflowPreparationMaterial;
  }): RuntimeDynamicWorkflowRequestMaterial;
}

export class DefaultRuntimeDynamicWorkflowRequestAssembler implements RuntimeDynamicWorkflowRequestAssembly {
  assemble(input: {
    readonly request: RuntimeExecutionPreparationInput;
    readonly assembly: RuntimeAssemblyPreparation;
    readonly confidence: RuntimeConfidencePreparation;
    readonly inspection: RuntimeExecutionPreparation['inspection'];
    readonly preparation: DynamicWorkflowPreparationMaterial;
  }): RuntimeDynamicWorkflowRequestMaterial {
    return RuntimeDynamicWorkflowRequestMaterial.from(input);
  }
}

export interface RuntimeDynamicWorkflowPreparer {
  prepare(input: {
    readonly request: RuntimeExecutionPreparationInput;
    readonly assembly: RuntimeAssemblyPreparation;
    readonly guardrails: RuntimeGuardrailPreparation;
    readonly confidence: RuntimeConfidencePreparation;
    readonly inspection: RuntimeExecutionPreparation['inspection'];
  }): RuntimeDynamicWorkflowPreparation;
}

export interface RuntimePreparationLifecyclePreparer {
  prepare(input: {
    readonly request: RuntimeExecutionPreparationInput;
    readonly assembly: RuntimeAssemblyPreparation;
    readonly guardrails: RuntimeGuardrailPreparation;
    readonly confidence: RuntimeConfidencePreparation;
    readonly dynamicWorkflow: RuntimeDynamicWorkflowPreparation;
  }): RuntimePreparation;
}

export interface RuntimeAccessPreparer {
  preflight(
    request: RuntimeExecutionPreparationInput,
  ): RuntimeExecutionPreparation['runtimeAccess'];
  settle(input: {
    readonly runtimeAccess: RuntimeExecutionPreparation['runtimeAccess'];
    readonly guardrails: RuntimeGuardrailPreparation;
  }): RuntimeExecutionPreparation['runtimeAccess'];
}

export interface PrepareRuntimeExecutionDependencies {
  readonly contextInspector: InspectContext;
  readonly confidenceEvaluator: EvaluateExecutionConfidence;
  readonly taskProfileDeriver: RuntimeTaskProfileDeriver;
  readonly policyHookDispatcher: RuntimePolicyHookDispatcher;
  readonly dynamicWorkflowPlanner: PlanDynamicWorkflow;
  readonly dynamicWorkflowMaterializer: MaterializeDynamicWorkflowPlan;
  readonly traceProjector: RuntimePreparationTraceProjector;
  readonly assemblyPreparer: RuntimeContextAssemblyPreparer;
  readonly guardrailPreparer: RuntimeGuardrailPreparer;
  readonly manifestPreparer: RuntimeManifestPreparer;
  readonly inspectionPreparer: RuntimeInspectionPreparer;
  readonly confidencePreparer: RuntimeConfidencePreparer;
  readonly dynamicWorkflowPreparer: RuntimeDynamicWorkflowPreparer;
  readonly runtimePreparationPreparer: RuntimePreparationLifecyclePreparer;
  readonly runtimeAccessPreparer: RuntimeAccessPreparer;
}

export class DefaultRuntimeContextAssemblyPreparer implements RuntimeContextAssemblyPreparer {
  constructor(
    private readonly assemblyPlanBuilder: ContextAssemblyPlanBuilder,
    private readonly handoffPackageMaterializer: ContextAssemblyHandoffPackageMaterializer,
    private readonly assemblyManifestProjector: RuntimeAssemblyManifestProjector,
    private readonly budgetReporter: RuntimeContextBudgetReporter =
      new DefaultRuntimeContextBudgetReporter(),
    private readonly assemblyInputAssembler: RuntimeContextAssemblyInputAssembly =
      new DefaultRuntimeContextAssemblyInputAssembler(),
    private readonly resultAssembler: RuntimeContextAssemblyPreparationResultAssembly =
      new DefaultRuntimeContextAssemblyPreparationResultAssembler(),
  ) {}

  prepare(input: RuntimeExecutionPreparationInput): RuntimeAssemblyPreparation {
    const budgetReport = this.budgetReporter.report(input);
    const assemblyPlan = this.assemblyPlanBuilder.build(this.assemblyInputAssembler.assemble({
      request: input,
      budgetReport,
    }));
    return this.resultAssembler.assemble({
      budgetReport,
      assemblyPlan,
      assembly: this.assemblyManifestProjector.project(assemblyPlan),
      handoffPackage: this.handoffPackageMaterializer.materialize(assemblyPlan),
    });
  }
}

export class RuntimeContextAssemblyInputMaterial {
  private constructor(private readonly input: {
    readonly request: RuntimeExecutionPreparationInput;
    readonly budgetReport: RuntimeExecutionPreparation['budgetReport'];
  }) {}

  static from(input: {
    readonly request: RuntimeExecutionPreparationInput;
    readonly budgetReport: RuntimeExecutionPreparation['budgetReport'];
  }): RuntimeContextAssemblyInputMaterial {
    return new RuntimeContextAssemblyInputMaterial(input);
  }

  assemblyInput(): CreateContextAssemblyPlanInput {
    const { request, budgetReport } = this.input;
    return {
      id: `${request.id}-assembly`,
      requestRefId: request.requestRefId,
      route: request.route,
      workspacePath: request.workspacePath,
      content: request.content,
      workAreaIds: request.workAreaIds,
      boundFlowIds: request.boundFlowIds,
      primaryFlowId: request.primaryFlowId,
      providerId: request.providerId,
      model: request.model,
      agent: request.agent,
      agentSource: request.agentSource,
      contextRefs: request.contextRefs,
      toolPolicy: request.toolPolicy,
      handoffFlow: request.handoffFlow,
      continuationState: request.continuationState,
      handoffReloadPlan: request.handoffReloadPlan,
      budget: { expectedUsage: budgetReport.usedByKind },
    };
  }
}

export class DefaultRuntimeGuardrailPreparer implements RuntimeGuardrailPreparer {
  constructor(
    private readonly policyHookDispatcher: RuntimePolicyHookDispatcher,
    private readonly dispatchInputAssembler: RuntimeGuardrailDispatchInputAssembly =
      new DefaultRuntimeGuardrailDispatchInputAssembler(),
    private readonly resultAssembler: RuntimeGuardrailPreparationResultAssembly =
      new DefaultRuntimeGuardrailPreparationResultAssembler(),
  ) {}

  prepare(input: { readonly assembly: RuntimeAssemblyPreparation }): RuntimeGuardrailPreparation {
    const handoffGuardDispatch = this.policyHookDispatcher.dispatch(
      this.dispatchInputAssembler.assemble(input),
    );
    return this.resultAssembler.assemble({ dispatch: handoffGuardDispatch });
  }
}

export class RuntimeGuardrailDispatchMaterial {
  private constructor(private readonly input: {
    readonly assembly: RuntimeAssemblyPreparation;
  }) {}

  static from(input: {
    readonly assembly: RuntimeAssemblyPreparation;
  }): RuntimeGuardrailDispatchMaterial {
    return new RuntimeGuardrailDispatchMaterial(input);
  }

  dispatchInput(): RuntimePolicyHookDispatchInput {
    const startRequirement = HandoffPackageStartRequirement.fromRuntimeMaterial({
      handoff: this.input.assembly.assemblyPlan.handoff,
    });
    return {
      event: 'before_subagent_start',
      ...startRequirement.dispatchMaterial(),
      handoffPackage: this.input.assembly.handoffPackage,
    };
  }
}

export class DefaultRuntimeManifestPreparer implements RuntimeManifestPreparer {
  constructor(
    private readonly manifestProjector: RuntimeManifestSnapshotProjector =
      new DefaultRuntimeManifestSnapshotProjector(),
    private readonly manifestInputAssembler: RuntimeManifestInputAssembly =
      new DefaultRuntimeManifestInputAssembler(),
  ) {}

  prepare(input: {
    readonly request: RuntimeExecutionPreparationInput;
    readonly assembly: RuntimeAssemblyPreparation;
  }): RuntimeExecutionPreparation['manifest'] {
    return this.manifestProjector.project(this.manifestInputAssembler.assemble(input));
  }
}

export class RuntimeManifestInputMaterial {
  private constructor(private readonly input: {
    readonly request: RuntimeExecutionPreparationInput;
    readonly assembly: RuntimeAssemblyPreparation;
  }) {}

  static from(input: {
    readonly request: RuntimeExecutionPreparationInput;
    readonly assembly: RuntimeAssemblyPreparation;
  }): RuntimeManifestInputMaterial {
    return new RuntimeManifestInputMaterial(input);
  }

  manifestInput(): Parameters<typeof createChatRuntimeManifestSnapshot>[0] {
    const { request, assembly } = this.input;
    return {
      id: request.manifestId,
      runId: request.runId,
      providerId: request.providerId,
      model: request.model,
      workspacePath: request.workspacePath,
      instructions: request.manifestInstructions,
      toolPolicy: request.toolPolicy,
      agent: request.agent,
      contextRefs: request.contextRefs,
      handoffFlow: request.handoffFlow,
      agentRuntimeProfile: request.agentRuntimeProfile,
      assembly: assembly.assembly,
      handoffPackage: assembly.handoffPackage,
    };
  }
}

export class DefaultRuntimeInspectionPreparer implements RuntimeInspectionPreparer {
  constructor(
    private readonly contextInspector: InspectContext,
    private readonly loadedContextProjector: RuntimeInspectionLoadedContextProjector =
      new DefaultRuntimeInspectionLoadedContextProjector(),
    private readonly inspectionRequestAssembler: RuntimeContextInspectionRequestAssembly =
      new DefaultRuntimeContextInspectionRequestAssembler(),
  ) {}

  prepare(input: {
    readonly request: RuntimeExecutionPreparationInput;
    readonly assembly: RuntimeAssemblyPreparation;
    readonly manifest: RuntimeExecutionPreparation['manifest'];
  }): RuntimeExecutionPreparation['inspection'] {
    return this.contextInspector.conduct(this.inspectionRequestAssembler.assemble({
      ...input,
      loadedContext: this.loadedContextProjector.project({ manifest: input.manifest }),
    }));
  }
}

export class RuntimeContextInspectionRequestMaterial {
  private constructor(private readonly input: {
    readonly request: RuntimeExecutionPreparationInput;
    readonly assembly: RuntimeAssemblyPreparation;
    readonly manifest: RuntimeExecutionPreparation['manifest'];
    readonly loadedContext: InspectContextInput['loadedContext'];
  }) {}

  static from(input: {
    readonly request: RuntimeExecutionPreparationInput;
    readonly assembly: RuntimeAssemblyPreparation;
    readonly manifest: RuntimeExecutionPreparation['manifest'];
    readonly loadedContext: InspectContextInput['loadedContext'];
  }): RuntimeContextInspectionRequestMaterial {
    return new RuntimeContextInspectionRequestMaterial(input);
  }

  inspectionInput(): InspectContextInput {
    return {
      requestRefId: this.input.request.requestRefId,
      runId: this.input.request.runId,
      agentRole: 'sub_agent',
      model: this.input.request.model,
      toolPolicy: this.input.request.toolPolicy,
      loadedContext: this.input.loadedContext,
      handoff: this.input.manifest.handoff,
      budgetReport: this.input.assembly.budgetReport,
      intent: this.input.request.intent,
    };
  }
}

export class DefaultRuntimeConfidencePreparer implements RuntimeConfidencePreparer {
  constructor(
    private readonly taskProfileDeriver: RuntimeTaskProfileDeriver,
    private readonly confidenceEvaluator: EvaluateExecutionConfidence,
    private readonly manifestProjector: RuntimeConfidenceManifestProjector =
      new DefaultRuntimeConfidenceManifestProjector(),
    private readonly evaluationRequestAssembler: RuntimeConfidenceEvaluationRequestAssembly =
      new DefaultRuntimeConfidenceEvaluationRequestAssembler(),
    private readonly resultAssembler: RuntimeConfidencePreparationResultAssembly =
      new DefaultRuntimeConfidencePreparationResultAssembler(),
  ) {}

  prepare(input: {
    readonly request: RuntimeExecutionPreparationInput;
    readonly assembly: RuntimeAssemblyPreparation;
    readonly manifest: RuntimeExecutionPreparation['manifest'];
    readonly inspection: RuntimeExecutionPreparation['inspection'];
  }): RuntimeConfidencePreparation {
    const confidenceRequest = RuntimeConfidencePreparationRequest.from(input.request);
    const confidencePolicy = confidenceRequest.confidencePolicy();
    const verificationSignals = confidenceRequest.verificationSignals();
    const runtimeTaskProfile = this.taskProfileDeriver.derive({
      assemblyPlan: input.assembly.assemblyPlan,
      inspection: input.inspection,
      verificationSignals,
      knowledgeEvidence: input.request.runtimeKnowledgeEvidence,
    });
    const confidence = this.confidenceEvaluator.conduct(
      this.evaluationRequestAssembler.assemble({
        request: input.request,
        runtimeManifest: this.manifestProjector.project({
          request: input.request,
          manifest: input.manifest,
        }),
        inspection: input.inspection,
        confidenceRequest,
        runtimeTaskProfile,
        verificationSignals,
      }),
    );

    return this.resultAssembler.assemble({
      lowConfidenceAction: confidencePolicy?.lowConfidenceAction(),
      verificationSignals,
      primaryAgentCandidate: confidenceRequest.primaryAgentCandidate(),
      runtimeTaskProfile,
      confidence,
    });
  }
}

export class RuntimeConfidenceEvaluationRequestMaterial {
  private constructor(private readonly input: {
    readonly request: RuntimeExecutionPreparationInput;
    readonly runtimeManifest: EvaluateExecutionConfidenceInput['runtimeManifest'];
    readonly inspection: RuntimeExecutionPreparation['inspection'];
    readonly confidenceRequest: RuntimeConfidencePreparationRequest;
    readonly runtimeTaskProfile: RuntimeConfidencePreparation['runtimeTaskProfile'];
    readonly verificationSignals: RuntimeConfidencePreparation['verificationSignals'];
  }) {}

  static from(input: {
    readonly request: RuntimeExecutionPreparationInput;
    readonly runtimeManifest: EvaluateExecutionConfidenceInput['runtimeManifest'];
    readonly inspection: RuntimeExecutionPreparation['inspection'];
    readonly confidenceRequest: RuntimeConfidencePreparationRequest;
    readonly runtimeTaskProfile: RuntimeConfidencePreparation['runtimeTaskProfile'];
    readonly verificationSignals: RuntimeConfidencePreparation['verificationSignals'];
  }): RuntimeConfidenceEvaluationRequestMaterial {
    return new RuntimeConfidenceEvaluationRequestMaterial(input);
  }

  evaluationInput(): EvaluateExecutionConfidenceInput {
    return {
      requestRef: this.input.request.requestRefId,
      userInstruction: this.input.request.content,
      task: {
        taskClass: this.input.confidenceRequest.taskClass(),
        ...this.input.confidenceRequest.confidencePolicy()?.evaluationTaskPolicyMaterial(),
      },
      workAreaIds: this.input.confidenceRequest.agentScope(),
      agentCandidates: this.input.confidenceRequest.agentCandidates(),
      runtimeManifest: this.input.runtimeManifest,
      contextInspectionReport: this.input.inspection,
      toolPolicy: this.input.request.toolPolicy,
      runtimeTaskProfile: this.input.runtimeTaskProfile,
      verificationSignals: this.input.verificationSignals,
    };
  }
}

export class DefaultRuntimeDynamicWorkflowPreparer implements RuntimeDynamicWorkflowPreparer {
  constructor(
    private readonly dynamicWorkflowPlanner: PlanDynamicWorkflow,
    private readonly dynamicWorkflowMaterializer: MaterializeDynamicWorkflowPlan,
    private readonly reviewEscalationPolicy: RuntimeDynamicWorkflowReviewEscalation,
    private readonly reviewEscalationSourceProjector: RuntimeDynamicWorkflowReviewEscalationSourceProjection =
      new DefaultRuntimeDynamicWorkflowReviewEscalationSourceProjector(),
    private readonly requestAssembler: RuntimeDynamicWorkflowRequestAssembly =
      new DefaultRuntimeDynamicWorkflowRequestAssembler(),
    private readonly preparationMaterialAssembler: RuntimeDynamicWorkflowPreparationMaterialAssembly =
      new DefaultRuntimeDynamicWorkflowPreparationMaterialAssembler(),
    private readonly resultAssembler: RuntimeDynamicWorkflowPreparationResultAssembly =
      new DefaultRuntimeDynamicWorkflowPreparationResultAssembler(),
  ) {}

  prepare(input: {
    readonly request: RuntimeExecutionPreparationInput;
    readonly assembly: RuntimeAssemblyPreparation;
    readonly guardrails: RuntimeGuardrailPreparation;
    readonly confidence: RuntimeConfidencePreparation;
    readonly inspection: RuntimeExecutionPreparation['inspection'];
  }): RuntimeDynamicWorkflowPreparation {
    const material = this.preparationMaterialAssembler.assemble({ request: input.request });
    const capabilityCards = material.planningCapabilityCards();
    const reviewEscalation = this.reviewEscalationPolicy.decisionFor(
      this.reviewEscalationSourceProjector.project({
        guardrails: input.guardrails,
        confidence: input.confidence,
      }),
    );

    return reviewEscalation.selectOutcome({
      reviewAgentRequested: () => this.prepareReviewWorkflow({
        input,
        material,
        capabilityCards,
      }),
      blockedByGuardrail: () => this.prepareCapabilityOnlyWorkflow(capabilityCards),
      confidenceSufficient: () => this.prepareCapabilityOnlyWorkflow(capabilityCards),
      differentLowConfidenceAction: () => this.prepareCapabilityOnlyWorkflow(capabilityCards),
    });
  }

  private prepareCapabilityOnlyWorkflow(
    capabilityCards: readonly AgentCapabilityCard[],
  ): RuntimeDynamicWorkflowPreparation {
    return this.resultAssembler.assemble({ capabilityCards });
  }

  private prepareReviewWorkflow(input: {
    readonly input: {
      readonly request: RuntimeExecutionPreparationInput;
      readonly assembly: RuntimeAssemblyPreparation;
      readonly confidence: RuntimeConfidencePreparation;
      readonly inspection: RuntimeExecutionPreparation['inspection'];
    };
    readonly material: DynamicWorkflowPreparationMaterial;
    readonly capabilityCards: readonly AgentCapabilityCard[];
  }): RuntimeDynamicWorkflowPreparation {
    const requestMaterial = this.requestAssembler.assemble({
      request: input.input.request,
      assembly: input.input.assembly,
      confidence: input.input.confidence,
      inspection: input.input.inspection,
      preparation: input.material,
    });
    const dynamicWorkflowPlan = this.dynamicWorkflowPlanner.conduct(requestMaterial.planningInput());
    return this.resultAssembler.assemble({
      capabilityCards: input.capabilityCards,
      dynamicWorkflowPlan,
      dynamicWorkflow: this.dynamicWorkflowMaterializer.conduct(
        requestMaterial.materializationInput(dynamicWorkflowPlan),
      ),
    });
  }
}

export class RuntimeDynamicWorkflowRequestMaterial {
  private constructor(private readonly input: {
    readonly request: RuntimeExecutionPreparationInput;
    readonly assembly: RuntimeAssemblyPreparation;
    readonly confidence: RuntimeConfidencePreparation;
    readonly inspection: RuntimeExecutionPreparation['inspection'];
    readonly preparation: DynamicWorkflowPreparationMaterial;
  }) {}

  static from(input: {
    readonly request: RuntimeExecutionPreparationInput;
    readonly assembly: RuntimeAssemblyPreparation;
    readonly confidence: RuntimeConfidencePreparation;
    readonly inspection: RuntimeExecutionPreparation['inspection'];
    readonly preparation: DynamicWorkflowPreparationMaterial;
  }): RuntimeDynamicWorkflowRequestMaterial {
    return new RuntimeDynamicWorkflowRequestMaterial(input);
  }

  planningInput(): Parameters<PlanDynamicWorkflow['conduct']>[0] {
    return {
      id: this.input.preparation.planningId(),
      userInstruction: this.input.request.content,
      assemblyPlan: this.input.assembly.assemblyPlan,
      runtimeTaskProfile: this.input.confidence.runtimeTaskProfile,
      confidence: this.input.confidence.confidence,
      inspection: this.input.inspection,
      availableAgents: this.input.preparation.planningCandidates(),
      primaryAgent: this.input.confidence.primaryAgentCandidate,
      spawnBudget: this.input.confidence.confidence.spawnBudget,
    };
  }

  materializationInput(
    plan: DynamicWorkflowPlan,
  ): Parameters<MaterializeDynamicWorkflowPlan['conduct']>[0] {
    return {
      id: this.input.preparation.materializationId(),
      plan,
      assemblyPlan: this.input.assembly.assemblyPlan,
      userInstruction: this.input.request.content,
      availableAgents: this.input.preparation.materializationCapabilityCards(),
    };
  }
}

export function createPrepareRuntimeExecutionUseCase(
  deps: PrepareRuntimeExecutionDependencies,
  dependencies: {
    readonly resultAssembler?: RuntimeExecutionPreparationResultAssembler;
  } = {},
): PrepareRuntimeExecution {
  const runner = new RuntimeExecutionPreparationRunner(
    deps,
    dependencies.resultAssembler,
  );

  return {
    conduct(input: RuntimeExecutionPreparationInput): RuntimeExecutionPreparation {
      return runner.prepare(input);
    },
  };
}

export class RuntimeExecutionPreparationRunner {
  private readonly resultAssembler: RuntimeExecutionPreparationResultAssembler;

  constructor(
    private readonly dependencies: PrepareRuntimeExecutionDependencies,
    resultAssembler?: RuntimeExecutionPreparationResultAssembler,
  ) {
    this.resultAssembler = resultAssembler
      ?? new DefaultRuntimeExecutionPreparationResultAssembler(dependencies.traceProjector);
  }

  prepare(input: RuntimeExecutionPreparationInput): RuntimeExecutionPreparation {
    const runtimeAccessPreflight = this.dependencies.runtimeAccessPreparer.preflight(input);
    const assembly = this.dependencies.assemblyPreparer.prepare(input);
    const guardrailPreparation = this.dependencies.guardrailPreparer.prepare({ assembly });
    const runtimeAccess = this.dependencies.runtimeAccessPreparer.settle({
      runtimeAccess: runtimeAccessPreflight,
      guardrails: guardrailPreparation,
    });
    const manifest = this.dependencies.manifestPreparer.prepare({ request: input, assembly });
    const inspection = this.dependencies.inspectionPreparer.prepare({ request: input, assembly, manifest });
    const confidencePreparation = this.dependencies.confidencePreparer.prepare({
      request: input,
      assembly,
      manifest,
      inspection,
    });
    const dynamicWorkflowPreparation = this.dependencies.dynamicWorkflowPreparer.prepare({
      request: input,
      assembly,
      guardrails: guardrailPreparation,
      confidence: confidencePreparation,
      inspection,
    });
    const runtimePreparation = this.dependencies.runtimePreparationPreparer.prepare({
      request: input,
      assembly,
      guardrails: guardrailPreparation,
      confidence: confidencePreparation,
      dynamicWorkflow: dynamicWorkflowPreparation,
    });

    return this.resultAssembler.assemble({
      request: input,
      runtimeAccess,
      assembly,
      manifest,
      guardrails: guardrailPreparation,
      inspection,
      confidence: confidencePreparation,
      dynamicWorkflow: dynamicWorkflowPreparation,
      runtimePreparation,
    });
  }
}

export class DefaultRuntimeExecutionPreparationResultAssembler
implements RuntimeExecutionPreparationResultAssembler {
  constructor(private readonly traceProjector: RuntimePreparationTraceProjector) {}

  assemble(input: RuntimeExecutionPreparationResultAssemblyInput): RuntimeExecutionPreparation {
    const preparation = RuntimeExecutionPreparationResultMaterial.from(input).preparation();
    return {
      ...preparation,
      traceProjection: {
        items: this.traceProjector.project(preparation),
      },
    };
  }
}

export class RuntimeExecutionPreparationResultMaterial {
  private constructor(private readonly input: {
    readonly request: RuntimeExecutionPreparationInput;
    readonly runtimeAccess: RuntimeExecutionPreparation['runtimeAccess'];
    readonly assembly: RuntimeAssemblyPreparation;
    readonly manifest: RuntimeExecutionPreparation['manifest'];
    readonly guardrails: RuntimeGuardrailPreparation;
    readonly inspection: RuntimeExecutionPreparation['inspection'];
    readonly confidence: RuntimeConfidencePreparation;
    readonly dynamicWorkflow: RuntimeDynamicWorkflowPreparation;
    readonly runtimePreparation: RuntimePreparation;
  }) {}

  static from(input: {
    readonly request: RuntimeExecutionPreparationInput;
    readonly runtimeAccess: RuntimeExecutionPreparation['runtimeAccess'];
    readonly assembly: RuntimeAssemblyPreparation;
    readonly manifest: RuntimeExecutionPreparation['manifest'];
    readonly guardrails: RuntimeGuardrailPreparation;
    readonly inspection: RuntimeExecutionPreparation['inspection'];
    readonly confidence: RuntimeConfidencePreparation;
    readonly dynamicWorkflow: RuntimeDynamicWorkflowPreparation;
    readonly runtimePreparation: RuntimePreparation;
  }): RuntimeExecutionPreparationResultMaterial {
    return new RuntimeExecutionPreparationResultMaterial(input);
  }

  preparation(): RuntimeExecutionPreparation {
    return {
      id: this.input.request.id,
      assemblyPlan: this.input.assembly.assemblyPlan,
      assembly: this.input.assembly.assembly,
      manifest: this.input.manifest,
      budgetReport: this.input.assembly.budgetReport,
      handoffPackage: this.input.assembly.handoffPackage,
      handoffReloadPlan: this.input.request.handoffReloadPlan,
      runtimeKnowledgeEvidence: WorkflowKnowledgeEvidenceSet
        .from(this.input.request.runtimeKnowledgeEvidence)
        .preparationEvidence(),
      guardrails: this.input.guardrails.guardrails,
      hookDispatchSummaries: this.input.guardrails.hookDispatchSummaries,
      blockingGuardrail: this.input.guardrails.blockingGuardrail,
      inspection: this.input.inspection,
      confidence: this.input.confidence.confidence,
      lowConfidenceAction: this.input.confidence.lowConfidenceAction,
      dynamicWorkflowPlan: this.input.dynamicWorkflow.dynamicWorkflowPlan,
      dynamicWorkflow: this.input.dynamicWorkflow.dynamicWorkflow,
      capabilityCards: this.input.dynamicWorkflow.capabilityCards,
      phaseRequirements: this.input.request.phaseRequirements,
      a2aReviewerLifecycle: this.input.request.a2aReviewerLifecycle,
      a2aReviewerWorkerSynthesis: this.input.request.a2aReviewerWorkerSynthesis,
      requestExecutionExpressionShadow: this.input.request.requestExecutionExpressionShadow,
      runtimeAccess: this.input.runtimeAccess,
      traceProjection: { items: [] },
    };
  }
}
