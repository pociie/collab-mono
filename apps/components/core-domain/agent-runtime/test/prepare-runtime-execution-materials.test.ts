import { describe, expect, it } from 'vitest';
import type {
  RuntimeExecutionPreparation,
  RuntimeExecutionPreparationInput,
} from '../application/ports/inbound/prepare-runtime-execution.js';
import {
  DefaultRuntimeExecutionPreparationResultAssembler,
  DefaultRuntimeConfidencePreparer,
  DefaultRuntimeContextAssemblyPreparer,
  DefaultRuntimeDynamicWorkflowPreparer,
  DefaultRuntimeGuardrailPreparer,
  DefaultRuntimeInspectionPreparer,
  DefaultRuntimeManifestPreparer,
  RuntimeContextAssemblyInputMaterial,
  RuntimeExecutionPreparationResultMaterial,
  RuntimeExecutionPreparationRunner,
  RuntimeManifestInputMaterial,
  createPrepareRuntimeExecutionUseCase,
  type PrepareRuntimeExecutionDependencies,
  type RuntimeContextAssemblyInputAssembly,
  type RuntimeContextAssemblyPreparationResultAssembly,
  type RuntimeContextInspectionRequestAssembly,
  type RuntimeAssemblyPreparation,
  type RuntimeConfidenceManifestProjector,
  type RuntimeConfidenceEvaluationRequestAssembly,
  type RuntimeConfidencePreparation,
  type RuntimeConfidencePreparationResultAssembly,
  type RuntimeContextBudgetReporter,
  type RuntimeDynamicWorkflowPreparation,
  type RuntimeDynamicWorkflowPreparationMaterialAssembly,
  type RuntimeDynamicWorkflowPreparationResultAssembly,
  type RuntimeDynamicWorkflowRequestAssembly,
  type RuntimeDynamicWorkflowReviewEscalationSourceProjection,
  type RuntimeExecutionPreparationResultAssembler,
  type RuntimeGuardrailDispatchInputAssembly,
  type RuntimeGuardrailPreparation,
  type RuntimeGuardrailPreparationResultAssembly,
  type RuntimeInspectionLoadedContextProjector,
  type RuntimeManifestInputAssembly,
  type RuntimeManifestSnapshotProjector,
  type RuntimeAccessPreparer,
} from '../application/use-cases/prepare-runtime-execution-use-case.js';
import type {
  ContextAssemblyHandoffPackageMaterializer,
  ContextAssemblyPlanBuilder,
} from '../application/chat-runtime-assembly.js';
import {
  DefaultRuntimeAccessPreparer,
} from '../application/runtime-preparation-lifecycle.js';
import {
  RuntimeEnforcementPostureError,
} from '../domain/decision-gate/index.js';
import type { RuntimeTaskProfile } from '../domain/confidence/index.js';
import type { RuntimePreparation } from '../domain/runtime-preparation/index.js';
import {
  DynamicWorkflowReviewEscalationDecision,
  DynamicWorkflowPreparationMaterial,
} from '../domain/workflow-declaration/index.js';
import { projectAgentRuntimePhaseRequirementSnapshot } from '../read-model.js';

describe('prepare runtime execution materials', () => {
  it('projects runtime preparation requests into context assembly input', () => {
    const material = RuntimeContextAssemblyInputMaterial.from({
      request: request(),
      budgetReport: budgetReport(),
    }).assemblyInput();

    expect(material).toMatchObject({
      id: 'rtprep-material-assembly',
      requestRefId: 'req-material',
      route: 'model_response',
      workspacePath: '/workspace',
      content: 'Explain the runtime.',
      budget: {
        expectedUsage: {
          workspace_file: 120,
        },
      },
    });
  });

  it('projects runtime manifest input without exposing preparation internals', () => {
    const material = RuntimeManifestInputMaterial.from({
      request: request(),
      assembly: assemblyPreparation(),
    }).manifestInput();

    expect(material).toMatchObject({
      id: 'manifest-material',
      runId: 'run-material',
      providerId: 'openai',
      model: 'gpt-test',
      workspacePath: '/workspace',
      assembly: {
        planId: 'rtprep-material-assembly',
      },
    });
  });

  it('projects final runtime preparation from prepared collaboration materials', () => {
    const preparation = RuntimeExecutionPreparationResultMaterial.from({
      request: request(),
      runtimeAccess: runtimeAccess(),
      assembly: assemblyPreparation(),
      manifest: manifest(),
      guardrails: guardrailPreparation(),
      inspection: inspection(),
      confidence: confidencePreparation(),
      dynamicWorkflow: dynamicWorkflowPreparation(),
      runtimePreparation: runtimePreparation(),
    }).preparation();

    expect(preparation).toMatchObject({
      id: 'rtprep-material',
      manifest: {
        id: 'manifest-material',
      },
      runtimeKnowledgeEvidence: [],
      guardrails: [],
      hookDispatchSummaries: [],
      confidence: {
        score: 0.91,
      },
      capabilityCards: [],
      traceProjection: {
        items: [],
      },
    });
  });

  it('preserves report-only phase requirements in final runtime preparation', () => {
    const phaseRequirement = projectAgentRuntimePhaseRequirementSnapshot({
      phaseId: 'phase-runtime-prep',
      phaseName: 'Runtime preparation review',
      primaryPattern: 'fan_out_fan_in',
      roleRequirements: [
        {
          role: 'reviewer',
          responsibility: 'review runtime preparation evidence',
          requiredCapabilities: ['runtime_trace_review'],
          outputContract: ['phase requirement trace finding'],
        },
      ],
      artifactBindings: [
        {
          artifactId: 'artifact-runtime-prep',
          artifactKind: 'planning_document',
          source: 'harness_engineering',
          path: 'docs/plan/harness/runtime-phase-requirement-consumption-follow-up.md',
          purpose: 'runtime trace evidence',
          fitnessEvidence: {
            status: 'advisory_findings',
            evidenceRefs: ['docs/plan/harness/runtime-phase-requirement-consumption-follow-up.md'],
            checkedBy: ['test_scope_reviewer'],
          },
        },
      ],
      validationRefs: [
        'core-domain/agent-runtime/test/prepare-runtime-execution-materials.test.ts',
      ],
      findings: ['operator cannot diagnose phase requirement during runtime preparation'],
    });

    const preparation = RuntimeExecutionPreparationResultMaterial.from({
      request: {
        ...request(),
        phaseRequirements: [phaseRequirement],
      },
      runtimeAccess: runtimeAccess(),
      assembly: assemblyPreparation(),
      manifest: manifest(),
      guardrails: guardrailPreparation(),
      inspection: inspection(),
      confidence: confidencePreparation(),
      dynamicWorkflow: dynamicWorkflowPreparation(),
      runtimePreparation: runtimePreparation(),
    }).preparation();

    expect(preparation.phaseRequirements).toEqual([phaseRequirement]);
  });

  it('preserves a report-only request expression shadow without granting execution evidence', () => {
    const requestExecutionExpressionShadow = {
      kind: 'runtime-request-execution-expression-shadow/v1',
      status: 'ready',
      reportOnly: true,
      authorityEffect: 'none',
      acceptedAsExecutionEvidence: false,
      consumerRef: '@collab/feature-agent-runtime/composition#runtimeExecutionPreparationUseCases',
      projectionId: 'projection:runtime-preparation-test',
      expressionDigest: `sha256:${'1'.repeat(64)}`,
      requestRevision: 'request:runtime-preparation-test:r1',
      requestDigest: `sha256:${'2'.repeat(64)}`,
      compositionRef: 'artifacts/loop-architecture/compositions/default-ai-execution-control/composition.json',
      compositionDigest: `sha256:${'3'.repeat(64)}`,
      mode: 'loop',
      topologyRequirement: 'none',
      expressionDisposition: 'complete_expression',
      missingFactCount: 0,
      conflictCount: 0,
      findingCodes: [],
      rollbackDisposition: 'disable_request_execution_expression_shadow',
    } as const;

    const preparation = RuntimeExecutionPreparationResultMaterial.from({
      request: {
        ...request(),
        requestExecutionExpressionShadow,
      },
      runtimeAccess: runtimeAccess(),
      assembly: assemblyPreparation(),
      manifest: manifest(),
      guardrails: guardrailPreparation(),
      inspection: inspection(),
      confidence: confidencePreparation(),
      dynamicWorkflow: dynamicWorkflowPreparation(),
      runtimePreparation: runtimePreparation(),
    }).preparation();

    expect(preparation.requestExecutionExpressionShadow).toEqual(
      requestExecutionExpressionShadow,
    );
    expect(preparation.requestExecutionExpressionShadow?.acceptedAsExecutionEvidence).toBe(false);
  });

  it('assembles final runtime preparation with injected trace projection', () => {
    const assembler = new DefaultRuntimeExecutionPreparationResultAssembler({
      project(input) {
        expect(input.id).toBe('rtprep-material');
        return [
          {
            kind: 'runtime_manifest',
            status: 'ok',
            summary: 'trace from assembler',
          },
        ] as never;
      },
    });

    const preparation = assembler.assemble({
      request: request(),
      runtimeAccess: runtimeAccess(),
      assembly: assemblyPreparation(),
      manifest: manifest(),
      guardrails: guardrailPreparation(),
      inspection: inspection(),
      confidence: confidencePreparation(),
      dynamicWorkflow: dynamicWorkflowPreparation(),
      runtimePreparation: runtimePreparation(),
    });

    expect(preparation).toMatchObject({
      id: 'rtprep-material',
      traceProjection: {
        items: [expect.objectContaining({ summary: 'trace from assembler' })],
      },
    });
  });

  it('builds an enforced runtime-access snapshot when the input is omitted', () => {
    const preparer = runtimeAccessPreparer();
    const preflight = preparer.preflight(request());
    const settled = preparer.settle({
      runtimeAccess: preflight,
      guardrails: guardrailPreparation(),
    });

    expect(settled).toMatchObject({
      posture: {
        mode: 'enforced',
        environment: 'production',
      },
      effectiveToolPolicy: request().toolPolicy,
      sandbox: {
        kind: 'runtime-filesystem-sandbox',
        workspaceRoot: '/workspace',
        mode: 'read_only',
      },
    });
    expect(settled.evaluations).toEqual([
      expect.objectContaining({
        ruleId: 'runtime.posture.enforced',
        enforcementMode: 'enforced',
        evaluatedDecision: 'allow',
        effectiveDecision: 'allow',
        wouldBlock: false,
        reason: 'runtime_posture_omitted_enforced',
      }),
      expect.objectContaining({
        ruleId: 'runtime.tool_policy.strict_parity',
        evaluatedDecision: 'allow',
        effectiveDecision: 'allow',
      }),
      expect.objectContaining({
        ruleId: 'runtime.sandbox.strict_parity',
        evaluatedDecision: 'allow',
        effectiveDecision: 'allow',
      }),
    ]);
    expect(settled.effectiveToolPolicy).not.toBe(request().toolPolicy);
    expect(settled.evaluations.every(evaluation => (
      !Object.hasOwn(evaluation, 'syntheticApproval')
    ))).toBe(true);
    expect(Object.hasOwn(settled, 'effectiveBlockingGuardrail')).toBe(false);
  });

  it.each(['local', 'test'] as const)(
    'keeps %s development-open runtime access at strict parity with an empty relaxation allowlist',
    environment => {
      const preparer = runtimeAccessPreparer();
      const input = {
        ...request(),
        runtimeAccess: {
          posture: developmentOpenPosture(environment),
          workspaceRoot: '/workspace/./',
          artifactRoot: '/runtime/artifacts',
          sessionRoot: '/runtime/sessions',
          tempRoot: '/runtime/temp',
          surface: 'local_cli' as const,
        },
      };
      const preflight = preparer.preflight(input);
      const blockingGuardrail = {
        hookName: 'validateHandoffPackage',
        event: 'before_subagent_start',
        decision: 'block',
        reason: 'handoff evidence is required',
        traceLabels: ['handoff:blocked'],
      } as const;
      const settled = preparer.settle({
        runtimeAccess: preflight,
        guardrails: {
          guardrails: [blockingGuardrail],
          hookDispatchSummaries: [],
          blockingGuardrail,
        },
      });

      expect(settled.posture).toMatchObject({
        mode: 'development_open',
        environment,
      });
      expect(settled.effectiveToolPolicy).toEqual(input.toolPolicy);
      expect(settled.sandbox).toMatchObject({
        workspaceRoot: '/workspace',
        artifactRoot: '/runtime/artifacts',
        sessionRoot: '/runtime/sessions',
        tempRoot: '/runtime/temp',
        execution: {
          surface: 'local_cli',
          providerNativeTools: 'disabled',
        },
      });
      expect(settled.effectiveBlockingGuardrail).toEqual(blockingGuardrail);
      expect(settled.effectiveBlockingGuardrail).not.toBe(blockingGuardrail);
      expect(settled.evaluations).toEqual(expect.arrayContaining([
        expect.objectContaining({
          ruleId: 'runtime.posture.development_open_empty_allowlist',
          enforcementMode: 'development_open',
          evaluatedDecision: 'allow',
          effectiveDecision: 'allow',
          wouldBlock: false,
          reason: 'runtime_posture_development_open_empty_allowlist',
        }),
        expect.objectContaining({
          ruleId: 'runtime.hook.validateHandoffPackage',
          strength: 'hard_safety',
          evaluatedDecision: 'block',
          effectiveDecision: 'block',
          wouldBlock: true,
        }),
      ]));
      expect(settled.evaluations.every(evaluation => (
        evaluation.evaluatedDecision === evaluation.effectiveDecision
        || (
          evaluation.evaluatedDecision === 'warn'
          && evaluation.effectiveDecision === 'allow_with_warning'
        )
      ))).toBe(true);
      expect(settled.evaluations.every(evaluation => (
        !Object.hasOwn(evaluation, 'syntheticApproval')
      ))).toBe(true);
    },
  );

  it.each([
    {
      label: 'unknown posture mode',
      runtimeAccess: {
        posture: { mode: 'unsupported', environment: 'local' },
        workspaceRoot: '/workspace',
      },
      reason: 'runtime_posture_mode_unknown',
    },
    {
      label: 'malformed runtime access',
      runtimeAccess: [],
      reason: 'runtime_access_material_malformed',
    },
    {
      label: 'production development-open posture',
      runtimeAccess: {
        posture: {
          ...developmentOpenPosture('local'),
          environment: 'production',
        },
        workspaceRoot: '/workspace',
      },
      reason: 'runtime_posture_production_open_denied',
    },
    {
      label: 'expired development-open posture',
      runtimeAccess: {
        posture: developmentOpenPosture('local', { expiresAt: RUNTIME_ACCESS_NOW }),
        workspaceRoot: '/workspace',
      },
      reason: 'runtime_posture_activation_expired',
    },
    {
      label: 'rootless development-open posture',
      runtimeAccess: {
        posture: developmentOpenPosture('local'),
      },
      workspacePath: undefined,
      reason: 'runtime_workspace_root_required',
    },
    {
      label: 'workspace root mismatch',
      runtimeAccess: {
        posture: { mode: 'enforced', environment: 'local' },
        workspaceRoot: '/different-workspace',
      },
      reason: 'runtime_workspace_root_mismatch',
    },
  ])('fails closed before preparation for $label', testCase => {
    let assemblyCalls = 0;
    const dependencies = prepareDependencies({
      runtimeAccessPreparer: runtimeAccessPreparer(),
    });
    const runner = new RuntimeExecutionPreparationRunner({
      ...dependencies,
      assemblyPreparer: {
        prepare(input) {
          assemblyCalls += 1;
          return dependencies.assemblyPreparer.prepare(input);
        },
      },
    });
    const input = {
      ...request(),
      workspacePath: 'workspacePath' in testCase ? testCase.workspacePath : request().workspacePath,
      runtimeAccess: testCase.runtimeAccess,
    } as RuntimeExecutionPreparationInput;

    try {
      runner.prepare(input);
      throw new Error('expected runtime access preparation to reject');
    } catch (error) {
      expect(error).toBeInstanceOf(RuntimeEnforcementPostureError);
      expect(error).toMatchObject({
        name: 'RuntimeEnforcementPostureError',
        message: 'runtime enforcement posture blocked',
        reason: testCase.reason,
        wouldBlock: true,
      });
    }
    expect(assemblyCalls).toBe(0);
  });

  it('lets the runner delegate final preparation assembly to an injected assembler', () => {
    const received: unknown[] = [];
    const preparedRuntime = runtimePreparation();
    const resultAssembler: RuntimeExecutionPreparationResultAssembler = {
      assemble(input) {
        received.push(input);
        return {
          id: `assembled-${input.request.id}`,
          assemblyPlan: input.assembly.assemblyPlan,
          assembly: input.assembly.assembly,
          manifest: input.manifest,
          budgetReport: input.assembly.budgetReport,
          runtimeKnowledgeEvidence: [],
          guardrails: input.guardrails.guardrails,
          hookDispatchSummaries: input.guardrails.hookDispatchSummaries,
          inspection: input.inspection,
          confidence: input.confidence.confidence,
          capabilityCards: input.dynamicWorkflow.capabilityCards,
          runtimeAccess: input.runtimeAccess,
          traceProjection: { items: [] },
        } as RuntimeExecutionPreparation;
      },
    };
    const runner = new RuntimeExecutionPreparationRunner(
      prepareDependencies({ runtimePreparation: preparedRuntime }),
      resultAssembler,
    );

    const preparation = runner.prepare(request());

    expect(preparation.id).toBe('assembled-rtprep-material');
    expect(received).toEqual([
      expect.objectContaining({
        request: expect.objectContaining({ id: 'rtprep-material' }),
        assembly: expect.objectContaining({
          assemblyPlan: expect.objectContaining({ id: 'rtprep-material-assembly' }),
        }),
        manifest: expect.objectContaining({ id: 'manifest-material' }),
        runtimePreparation: preparedRuntime,
      }),
    ]);
  });

  it('lets the use-case factory delegate final preparation assembly to an injected assembler', () => {
    const received: unknown[] = [];
    const resultAssembler: RuntimeExecutionPreparationResultAssembler = {
      assemble(input) {
        received.push({
          requestId: input.request.id,
          manifestId: input.manifest.id,
        });
        return {
          id: `factory-${input.request.id}`,
          assemblyPlan: input.assembly.assemblyPlan,
          assembly: input.assembly.assembly,
          manifest: input.manifest,
          budgetReport: input.assembly.budgetReport,
          runtimeKnowledgeEvidence: [],
          guardrails: input.guardrails.guardrails,
          hookDispatchSummaries: input.guardrails.hookDispatchSummaries,
          inspection: input.inspection,
          confidence: input.confidence.confidence,
          capabilityCards: input.dynamicWorkflow.capabilityCards,
          runtimeAccess: input.runtimeAccess,
          traceProjection: { items: [] },
        } as RuntimeExecutionPreparation;
      },
    };

    const preparation = createPrepareRuntimeExecutionUseCase(prepareDependencies(), {
      resultAssembler,
    }).conduct(request());

    expect(preparation.id).toBe('factory-rtprep-material');
    expect(received).toEqual([
      {
        requestId: 'rtprep-material',
        manifestId: 'manifest-material',
      },
    ]);
  });

  it('prepares guardrails through an injected dispatch input assembler', () => {
    const received: unknown[] = [];
    const dispatchInputAssembler: RuntimeGuardrailDispatchInputAssembly = {
      assemble(input) {
        received.push({ assemble: input.assembly.assemblyPlan.id });
        return {
          event: 'before_subagent_start',
          requiresHandoff: true,
          handoffPackage: { id: 'handoff-from-dispatch-assembler' } as never,
        };
      },
    };
    const summary = {
      event: 'before_subagent_start',
      hookCount: 0,
      blockedCount: 0,
      warningCount: 0,
    };
    const preparer = new DefaultRuntimeGuardrailPreparer(
      {
        dispatch(input) {
          received.push({ dispatch: input });
          return {
            event: input.event,
            hookResults: [],
            summary,
          } as never;
        },
      },
      dispatchInputAssembler,
    );

    const prepared = preparer.prepare({ assembly: assemblyPreparation() });

    expect(prepared).toMatchObject({
      guardrails: [],
      hookDispatchSummaries: [summary],
      blockingGuardrail: undefined,
    });
    expect(received).toEqual([
      { assemble: 'rtprep-material-assembly' },
      expect.objectContaining({
        dispatch: expect.objectContaining({
          event: 'before_subagent_start',
          requiresHandoff: true,
          handoffPackage: expect.objectContaining({ id: 'handoff-from-dispatch-assembler' }),
        }),
      }),
    ]);
  });

  it('assembles guardrail preparation results through an injected collaborator', () => {
    const received: unknown[] = [];
    const summary = {
      event: 'before_subagent_start',
      hookCount: 1,
      blockedCount: 0,
      warningCount: 1,
    };
    const resultAssembler: RuntimeGuardrailPreparationResultAssembly = {
      assemble(input) {
        received.push({
          event: input.dispatch.event,
          hookCount: input.dispatch.hookResults.length,
        });
        return {
          guardrails: input.dispatch.hookResults,
          hookDispatchSummaries: [input.dispatch.summary],
        };
      },
    };
    const preparer = new DefaultRuntimeGuardrailPreparer(
      {
        dispatch(input) {
          return {
            event: input.event,
            hookResults: [
              {
                id: 'guardrail-warning',
                status: 'warning',
                summary: 'Injected guardrail warning.',
              },
            ],
            summary,
          } as never;
        },
      },
      undefined,
      resultAssembler,
    );

    const prepared = preparer.prepare({ assembly: assemblyPreparation() });

    expect(prepared).toMatchObject({
      guardrails: [expect.objectContaining({ id: 'guardrail-warning' })],
      hookDispatchSummaries: [summary],
    });
    expect(prepared.blockingGuardrail).toBeUndefined();
    expect(received).toEqual([
      {
        event: 'before_subagent_start',
        hookCount: 1,
      },
    ]);
  });

  it('prepares context assembly through an injected budget reporter', () => {
    let receivedAssemblyInput: Parameters<ContextAssemblyPlanBuilder['build']>[0] | undefined;
    const budgetReporter: RuntimeContextBudgetReporter = {
      report(input) {
        expect(input.id).toBe('rtprep-material');
        return {
          usedByKind: { injected_budget: 42 },
          exceededKinds: [],
        } as unknown as RuntimeExecutionPreparation['budgetReport'];
      },
    };
    const assemblyPlanBuilder = {
      build(input: Parameters<ContextAssemblyPlanBuilder['build']>[0]) {
        receivedAssemblyInput = input;
        return {
          id: input.id,
          budget: { expectedUsage: input.budget?.expectedUsage ?? {} },
        } as unknown as RuntimeAssemblyPreparation['assemblyPlan'];
      },
    } as ContextAssemblyPlanBuilder;
    const handoffPackageMaterializer = {
      materialize: () => undefined,
    } as unknown as ContextAssemblyHandoffPackageMaterializer;
    const assemblyManifestProjector = {
      project(plan: RuntimeAssemblyPreparation['assemblyPlan']) {
        return { planId: plan.id } as unknown as RuntimeAssemblyPreparation['assembly'];
      },
    };
    const preparer = new DefaultRuntimeContextAssemblyPreparer(
      assemblyPlanBuilder,
      handoffPackageMaterializer,
      assemblyManifestProjector,
      budgetReporter,
    );

    const preparation = preparer.prepare(request());

    expect(receivedAssemblyInput).toMatchObject({
      budget: {
        expectedUsage: { injected_budget: 42 },
      },
    });
    expect(preparation.budgetReport).toMatchObject({
      usedByKind: { injected_budget: 42 },
    });
    expect(preparation.assembly).toMatchObject({
      planId: 'rtprep-material-assembly',
    });
  });

  it('prepares context assembly through an injected assembly input assembler', () => {
    let receivedAssemblyInput: Parameters<ContextAssemblyPlanBuilder['build']>[0] | undefined;
    const assemblyInputAssembler: RuntimeContextAssemblyInputAssembly = {
      assemble(input) {
        expect(input.request.id).toBe('rtprep-material');
        expect(input.budgetReport).toMatchObject({
          usedByKind: { workspace_file: 120 },
        });
        return {
          id: 'assembly-from-input-assembler',
          requestRefId: input.request.requestRefId,
          route: input.request.route,
          content: 'assembled by injected input assembler',
          workAreaIds: ['injected-work-area'],
          boundFlowIds: [],
          primaryFlowId: 'injected-flow',
          budget: { expectedUsage: { injected_assembly: 77 } },
          toolPolicy: input.request.toolPolicy,
        };
      },
    };
    const assemblyPlanBuilder = {
      build(input: Parameters<ContextAssemblyPlanBuilder['build']>[0]) {
        receivedAssemblyInput = input;
        return {
          id: input.id,
          route: input.route,
          content: input.content,
          budget: { expectedUsage: input.budget?.expectedUsage ?? {} },
        } as unknown as RuntimeAssemblyPreparation['assemblyPlan'];
      },
    } as ContextAssemblyPlanBuilder;
    const handoffPackageMaterializer = {
      materialize: () => undefined,
    } as unknown as ContextAssemblyHandoffPackageMaterializer;
    const assemblyManifestProjector = {
      project(plan: RuntimeAssemblyPreparation['assemblyPlan']) {
        return { planId: plan.id } as unknown as RuntimeAssemblyPreparation['assembly'];
      },
    };
    const budgetReporter: RuntimeContextBudgetReporter = {
      report() {
        return {
          usedByKind: { workspace_file: 120 },
          exceededKinds: [],
        } as unknown as RuntimeExecutionPreparation['budgetReport'];
      },
    };
    const preparer = new DefaultRuntimeContextAssemblyPreparer(
      assemblyPlanBuilder,
      handoffPackageMaterializer,
      assemblyManifestProjector,
      budgetReporter,
      assemblyInputAssembler,
    );

    const preparation = preparer.prepare(request());

    expect(receivedAssemblyInput).toMatchObject({
      id: 'assembly-from-input-assembler',
      content: 'assembled by injected input assembler',
      budget: {
        expectedUsage: { injected_assembly: 77 },
      },
    });
    expect(preparation.assemblyPlan).toMatchObject({
      id: 'assembly-from-input-assembler',
    });
    expect(preparation.assembly).toMatchObject({
      planId: 'assembly-from-input-assembler',
    });
  });

  it('assembles context assembly preparation results through an injected collaborator', () => {
    const received: unknown[] = [];
    const handoffPackage = {
      id: 'handoff-from-materializer',
    } as unknown as RuntimeAssemblyPreparation['handoffPackage'];
    const resultAssembler: RuntimeContextAssemblyPreparationResultAssembly = {
      assemble(input) {
        received.push({
          budgetReport: input.budgetReport,
          assemblyPlanId: input.assemblyPlan.id,
          assembly: input.assembly,
          handoffPackage: input.handoffPackage,
        });
        return {
          budgetReport: input.budgetReport,
          assemblyPlan: input.assemblyPlan,
          assembly: {
            ...input.assembly,
            assembledBy: 'result-assembler',
          } as RuntimeAssemblyPreparation['assembly'],
          handoffPackage: input.handoffPackage,
        };
      },
    };
    const assemblyPlanBuilder = {
      build(input: Parameters<ContextAssemblyPlanBuilder['build']>[0]) {
        return {
          id: input.id,
          handoff: undefined,
        } as unknown as RuntimeAssemblyPreparation['assemblyPlan'];
      },
    } as ContextAssemblyPlanBuilder;
    const handoffPackageMaterializer = {
      materialize: () => handoffPackage,
    } as unknown as ContextAssemblyHandoffPackageMaterializer;
    const assemblyManifestProjector = {
      project(plan: RuntimeAssemblyPreparation['assemblyPlan']) {
        return { planId: plan.id } as unknown as RuntimeAssemblyPreparation['assembly'];
      },
    };
    const budgetReporter: RuntimeContextBudgetReporter = {
      report() {
        return budgetReport();
      },
    };
    const preparer = new DefaultRuntimeContextAssemblyPreparer(
      assemblyPlanBuilder,
      handoffPackageMaterializer,
      assemblyManifestProjector,
      budgetReporter,
      undefined,
      resultAssembler,
    );

    const preparation = preparer.prepare(request());

    expect(preparation).toMatchObject({
      assembly: {
        planId: 'rtprep-material-assembly',
        assembledBy: 'result-assembler',
      },
      handoffPackage,
    });
    expect(received).toEqual([
      {
        budgetReport: expect.objectContaining({
          usedByKind: { workspace_file: 120 },
        }),
        assemblyPlanId: 'rtprep-material-assembly',
        assembly: { planId: 'rtprep-material-assembly' },
        handoffPackage,
      },
    ]);
  });

  it('prepares runtime manifest through an injected manifest projector', () => {
    const received: Parameters<RuntimeManifestSnapshotProjector['project']>[0][] = [];
    const manifestProjector: RuntimeManifestSnapshotProjector = {
      project(input) {
        received.push(input);
        return {
          id: `projected-${input.id}`,
          runId: input.runId,
          loadedContext: [],
        } as unknown as RuntimeExecutionPreparation['manifest'];
      },
    };
    const preparer = new DefaultRuntimeManifestPreparer(manifestProjector);

    const projected = preparer.prepare({
      request: request(),
      assembly: assemblyPreparation(),
    });

    expect(projected).toMatchObject({
      id: 'projected-manifest-material',
      runId: 'run-material',
    });
    expect(received).toEqual([
      expect.objectContaining({
        id: 'manifest-material',
        runId: 'run-material',
        assembly: expect.objectContaining({
          planId: 'rtprep-material-assembly',
        }),
      }),
    ]);
  });

  it('prepares runtime manifest through an injected manifest input assembler', () => {
    const received: unknown[] = [];
    const manifestInputAssembler: RuntimeManifestInputAssembly = {
      assemble(input) {
        received.push({ assemble: input });
        return {
          id: 'manifest-from-input-assembler',
          runId: input.request.runId,
          providerId: 'assembler-provider',
          model: 'assembler-model',
          workspacePath: '/assembler',
          toolPolicy: input.request.toolPolicy,
          contextRefs: [],
          assembly: input.assembly.assembly,
        };
      },
    };
    const manifestProjector: RuntimeManifestSnapshotProjector = {
      project(input) {
        received.push({ project: input });
        return {
          id: input.id,
          runId: input.runId,
          providerId: input.providerId,
          model: input.model,
          loadedContext: [],
        } as unknown as RuntimeExecutionPreparation['manifest'];
      },
    };
    const preparer = new DefaultRuntimeManifestPreparer(manifestProjector, manifestInputAssembler);

    const projected = preparer.prepare({
      request: request(),
      assembly: assemblyPreparation(),
    });

    expect(projected).toMatchObject({
      id: 'manifest-from-input-assembler',
      providerId: 'assembler-provider',
      model: 'assembler-model',
    });
    expect(received).toEqual([
      expect.objectContaining({
        assemble: expect.objectContaining({
          request: expect.objectContaining({ id: 'rtprep-material' }),
          assembly: expect.objectContaining({
            assemblyPlan: expect.objectContaining({ id: 'rtprep-material-assembly' }),
          }),
        }),
      }),
      expect.objectContaining({
        project: expect.objectContaining({
          id: 'manifest-from-input-assembler',
          providerId: 'assembler-provider',
        }),
      }),
    ]);
  });

  it('prepares context inspection through an injected loaded context projector', () => {
    const received: unknown[] = [];
    const contextInspector = {
      conduct(input: unknown) {
        received.push(input);
        return inspection();
      },
    };
    const loadedContextProjector: RuntimeInspectionLoadedContextProjector = {
      project(input) {
        expect(input.manifest.id).toBe('manifest-material');
        return [
          {
            kind: 'session_recall',
            label: 'Injected recall',
            excerpt: 'Loaded by injected projector',
          },
        ];
      },
    };
    const preparer = new DefaultRuntimeInspectionPreparer(contextInspector, loadedContextProjector);

    const report = preparer.prepare({
      request: request(),
      assembly: assemblyPreparation(),
      manifest: manifest(),
    });

    expect(report).toMatchObject({
      status: 'sufficient',
    });
    expect(received).toEqual([
      expect.objectContaining({
        requestRefId: 'req-material',
        loadedContext: [
          {
            kind: 'session_recall',
            label: 'Injected recall',
            excerpt: 'Loaded by injected projector',
          },
        ],
      }),
    ]);
  });

  it('prepares context inspection through an injected inspection request assembler', () => {
    const received: unknown[] = [];
    const inspectionRequestAssembler: RuntimeContextInspectionRequestAssembly = {
      assemble(input) {
        received.push({ assemble: input });
        return {
          requestRefId: 'assembled-inspection-request',
          runId: input.request.runId,
          agentRole: 'sub_agent',
          model: 'assembled-inspection-model',
          toolPolicy: input.request.toolPolicy,
          loadedContext: input.loadedContext,
          handoff: input.manifest.handoff,
          budgetReport: input.assembly.budgetReport,
          intent: input.request.intent,
        };
      },
    };
    const preparer = new DefaultRuntimeInspectionPreparer(
      {
        conduct(input: unknown) {
          received.push({ conduct: input });
          return inspection();
        },
      },
      {
        project() {
          return [
            {
              kind: 'workspace_file',
              label: 'Injected file',
              excerpt: 'Loaded by projector before request assembly',
            },
          ];
        },
      },
      inspectionRequestAssembler,
    );

    const report = preparer.prepare({
      request: request(),
      assembly: assemblyPreparation(),
      manifest: manifest(),
    });

    expect(report).toMatchObject({
      status: 'sufficient',
    });
    expect(received).toEqual([
      expect.objectContaining({
        assemble: expect.objectContaining({
          request: expect.objectContaining({ id: 'rtprep-material' }),
          loadedContext: [
            {
              kind: 'workspace_file',
              label: 'Injected file',
              excerpt: 'Loaded by projector before request assembly',
            },
          ],
        }),
      }),
      expect.objectContaining({
        conduct: expect.objectContaining({
          requestRefId: 'assembled-inspection-request',
          model: 'assembled-inspection-model',
        }),
      }),
    ]);
  });

  it('prepares confidence evaluation through an injected runtime manifest projector', () => {
    const received: unknown[] = [];
    const taskProfile = { taskKind: 'test-profile' } as unknown as RuntimeTaskProfile;
    const manifestProjector: RuntimeConfidenceManifestProjector = {
      project(input) {
        expect(input.request.id).toBe('rtprep-material');
        expect(input.manifest.id).toBe('manifest-material');
        return {
          provider: 'projected-provider',
          model: 'projected-model',
          workspacePath: '/projected',
          loadedContextCount: 77,
        };
      },
    };
    const preparer = new DefaultRuntimeConfidencePreparer(
      {
        derive(input: unknown) {
          received.push({ derive: input });
          return taskProfile;
        },
      },
      {
        conduct(input: unknown) {
          received.push({ conduct: input });
          return {
            score: 0.88,
            threshold: 0.7,
            decision: 'proceed',
          } as unknown as RuntimeConfidencePreparation['confidence'];
        },
      },
      manifestProjector,
    );

    const confidence = preparer.prepare({
      request: request(),
      assembly: assemblyPreparation(),
      manifest: manifest(),
      inspection: inspection(),
    });

    expect(confidence).toMatchObject({
      confidence: {
        score: 0.88,
      },
      runtimeTaskProfile: taskProfile,
    });
    expect(received).toEqual([
      expect.objectContaining({
        derive: expect.objectContaining({
          assemblyPlan: assemblyPreparation().assemblyPlan,
        }),
      }),
      expect.objectContaining({
        conduct: expect.objectContaining({
          runtimeManifest: {
            provider: 'projected-provider',
            model: 'projected-model',
            workspacePath: '/projected',
            loadedContextCount: 77,
          },
          runtimeTaskProfile: taskProfile,
        }),
      }),
    ]);
  });

  it('prepares confidence evaluation through an injected evaluation request assembler', () => {
    const received: unknown[] = [];
    const taskProfile = { taskKind: 'assembled-profile' } as unknown as RuntimeTaskProfile;
    const evaluationRequestAssembler: RuntimeConfidenceEvaluationRequestAssembly = {
      assemble(input) {
        received.push({ assemble: input });
        return {
          requestRef: 'assembled-request-ref',
          userInstruction: 'assembled instruction',
          workAreaIds: ['assembled-area'],
          runtimeManifest: {
            provider: 'assembled-provider',
            model: 'assembled-model',
            workspacePath: '/assembled',
            loadedContextCount: 1,
          },
          contextInspectionReport: input.inspection,
          toolPolicy: input.request.toolPolicy,
          runtimeTaskProfile: input.runtimeTaskProfile,
          verificationSignals: input.verificationSignals,
        };
      },
    };
    const preparer = new DefaultRuntimeConfidencePreparer(
      {
        derive(input: unknown) {
          received.push({ derive: input });
          return taskProfile;
        },
      },
      {
        conduct(input: unknown) {
          received.push({ conduct: input });
          return {
            score: 0.82,
            threshold: 0.7,
            decision: 'proceed',
          } as unknown as RuntimeConfidencePreparation['confidence'];
        },
      },
      {
        project() {
          return {
            provider: 'projector-provider',
            model: 'projector-model',
            workspacePath: '/projector',
            loadedContextCount: 5,
          };
        },
      },
      evaluationRequestAssembler,
    );

    const confidence = preparer.prepare({
      request: request(),
      assembly: assemblyPreparation(),
      manifest: manifest(),
      inspection: inspection(),
    });

    expect(confidence.confidence).toMatchObject({
      score: 0.82,
    });
    expect(received).toEqual([
      expect.objectContaining({ derive: expect.anything() }),
      expect.objectContaining({
        assemble: expect.objectContaining({
          request: expect.objectContaining({ id: 'rtprep-material' }),
          runtimeManifest: expect.objectContaining({ provider: 'projector-provider' }),
          runtimeTaskProfile: taskProfile,
        }),
      }),
      expect.objectContaining({
        conduct: expect.objectContaining({
          requestRef: 'assembled-request-ref',
          runtimeManifest: expect.objectContaining({ provider: 'assembled-provider' }),
          runtimeTaskProfile: taskProfile,
        }),
      }),
    ]);
  });

  it('assembles confidence preparation results through an injected collaborator', () => {
    const received: unknown[] = [];
    const taskProfile = { taskKind: 'result-profile' } as unknown as RuntimeTaskProfile;
    const resultAssembler: RuntimeConfidencePreparationResultAssembly = {
      assemble(input) {
        received.push({
          score: input.confidence.score,
          hasVerificationSignals: input.verificationSignals !== undefined,
          runtimeTaskProfile: input.runtimeTaskProfile,
        });
        return {
          lowConfidenceAction: input.lowConfidenceAction,
          verificationSignals: input.verificationSignals,
          primaryAgentCandidate: input.primaryAgentCandidate,
          runtimeTaskProfile: input.runtimeTaskProfile,
          confidence: input.confidence,
        };
      },
    };
    const preparer = new DefaultRuntimeConfidencePreparer(
      {
        derive() {
          return taskProfile;
        },
      },
      {
        conduct() {
          return {
            score: 0.79,
            threshold: 0.7,
            decision: 'proceed',
          } as unknown as RuntimeConfidencePreparation['confidence'];
        },
      },
      undefined,
      undefined,
      resultAssembler,
    );

    const confidence = preparer.prepare({
      request: request(),
      assembly: assemblyPreparation(),
      manifest: manifest(),
      inspection: inspection(),
    });

    expect(confidence).toMatchObject({
      confidence: {
        score: 0.79,
      },
      runtimeTaskProfile: taskProfile,
    });
    expect(received).toEqual([
      {
        score: 0.79,
        hasVerificationSignals: false,
        runtimeTaskProfile: taskProfile,
      },
    ]);
  });

  it('prepares dynamic workflow capability material through an injected preparation material assembler', () => {
    const received: unknown[] = [];
    const preparationMaterialAssembler: RuntimeDynamicWorkflowPreparationMaterialAssembly = {
      assemble(input) {
        received.push(input);
        return DynamicWorkflowPreparationMaterial.from({
          sourceId: 'dynamic-material-assembler',
          agentCandidates: [
            {
              id: 'assembled-agent',
              name: 'Assembled Agent',
              tier: 'team',
              scope: ['assembled'],
              skills: ['assembled.skill'],
            },
          ],
        });
      },
    };
    const preparer = new DefaultRuntimeDynamicWorkflowPreparer(
      {
        conduct() {
          throw new Error('planner should not be called when review planning is not required');
        },
      },
      {
        conduct() {
          throw new Error('materializer should not be called when review planning is not required');
        },
      },
      {
        decisionFor() {
          return DynamicWorkflowReviewEscalationDecision.confidenceSufficient();
        },
      },
      undefined,
      undefined,
      preparationMaterialAssembler,
    );

    const prepared = preparer.prepare({
      request: request(),
      assembly: assemblyPreparation(),
      guardrails: guardrailPreparation(),
      confidence: confidencePreparation(),
      inspection: inspection(),
    });

    expect(received).toEqual([
      expect.objectContaining({
        request: expect.objectContaining({ id: 'rtprep-material' }),
      }),
    ]);
    expect(prepared.dynamicWorkflowPlan).toBeUndefined();
    expect(prepared.dynamicWorkflow).toBeUndefined();
    expect(prepared).toMatchObject({
      capabilityCards: [
        expect.objectContaining({
          id: 'assembled-agent',
          name: 'Assembled Agent',
          skills: ['assembled.skill'],
        }),
      ],
    });
  });

  it('prepares dynamic workflow through an injected request assembler', () => {
    const received: unknown[] = [];
    const dynamicWorkflowPlan = {
      id: 'dynamic-plan-from-planner',
      nodes: [],
      edges: [],
    };
    const materializedWorkflow = {
      workflowPlanId: 'dynamic-plan-from-planner',
      status: 'materialized',
      nodes: [],
    };
    const reviewEscalationSourceProjector: RuntimeDynamicWorkflowReviewEscalationSourceProjection =
      {
        project(input) {
          received.push({ escalationSource: input.confidence.confidence.score });
          return {
            lowConfidenceAction: input.confidence.lowConfidenceAction,
          } as never;
        },
      };
    const requestAssembler: RuntimeDynamicWorkflowRequestAssembly = {
      assemble(input) {
        received.push({ assemble: input.request.id });
        return {
          planningInput() {
            return {
              id: 'planning-from-assembler',
              userInstruction: input.request.content,
              assemblyPlan: input.assembly.assemblyPlan,
              confidence: input.confidence.confidence,
              inspection: input.inspection,
              availableAgents: [],
              spawnBudget: 1,
            };
          },
          materializationInput(plan: { readonly id: string }) {
            return {
              id: `materialize-${plan.id}`,
              plan,
              assemblyPlan: input.assembly.assemblyPlan,
              userInstruction: input.request.content,
              availableAgents: [],
            };
          },
        } as unknown as ReturnType<RuntimeDynamicWorkflowRequestAssembly['assemble']>;
      },
    };
    const preparer = new DefaultRuntimeDynamicWorkflowPreparer(
      {
        conduct(input: unknown) {
          received.push({ plan: input });
          return dynamicWorkflowPlan as never;
        },
      },
      {
        conduct(input: unknown) {
          received.push({ materialize: input });
          return materializedWorkflow as never;
        },
      },
      {
        decisionFor(input: unknown) {
          received.push({ escalation: input });
          return DynamicWorkflowReviewEscalationDecision.reviewAgentRequested();
        },
      },
      reviewEscalationSourceProjector,
      requestAssembler,
    );

    const prepared = preparer.prepare({
      request: request(),
      assembly: assemblyPreparation(),
      guardrails: guardrailPreparation(),
      confidence: confidencePreparation(),
      inspection: inspection(),
    });

    expect(prepared).toMatchObject({
      dynamicWorkflowPlan,
      dynamicWorkflow: materializedWorkflow,
    });
    expect(received).toEqual([
      { escalationSource: 0.91 },
      expect.objectContaining({ escalation: expect.anything() }),
      { assemble: 'rtprep-material' },
      expect.objectContaining({
        plan: expect.objectContaining({
          id: 'planning-from-assembler',
        }),
      }),
      expect.objectContaining({
        materialize: expect.objectContaining({
          id: 'materialize-dynamic-plan-from-planner',
          plan: dynamicWorkflowPlan,
        }),
      }),
    ]);
  });

  it('assembles dynamic workflow preparation results through an injected collaborator', () => {
    const received: unknown[] = [];
    const dynamicWorkflowPlan = {
      id: 'dynamic-plan-result-assembler',
      nodes: [],
      edges: [],
    };
    const materializedWorkflow = {
      workflowPlanId: 'dynamic-plan-result-assembler',
      status: 'materialized',
      nodes: [],
    };
    const resultAssembler: RuntimeDynamicWorkflowPreparationResultAssembly = {
      assemble(input) {
        received.push({
          capabilityCardCount: input.capabilityCards.length,
          dynamicWorkflowPlanId: input.dynamicWorkflowPlan?.id,
          materializedWorkflowId: input.dynamicWorkflow?.workflowPlanId,
        });
        return {
          capabilityCards: input.capabilityCards,
          dynamicWorkflowPlan: input.dynamicWorkflowPlan,
          dynamicWorkflow: input.dynamicWorkflow,
        };
      },
    };
    const preparer = new DefaultRuntimeDynamicWorkflowPreparer(
      {
        conduct() {
          return dynamicWorkflowPlan as never;
        },
      },
      {
        conduct() {
          return materializedWorkflow as never;
        },
      },
      {
        decisionFor() {
          return DynamicWorkflowReviewEscalationDecision.reviewAgentRequested();
        },
      },
      undefined,
      undefined,
      undefined,
      resultAssembler,
    );

    const prepared = preparer.prepare({
      request: request(),
      assembly: assemblyPreparation(),
      guardrails: guardrailPreparation(),
      confidence: confidencePreparation(),
      inspection: inspection(),
    });

    expect(prepared).toMatchObject({
      dynamicWorkflowPlan,
      dynamicWorkflow: materializedWorkflow,
    });
    expect(received).toEqual([
      {
        capabilityCardCount: 0,
        dynamicWorkflowPlanId: 'dynamic-plan-result-assembler',
        materializedWorkflowId: 'dynamic-plan-result-assembler',
      },
    ]);
  });
});

const request = (): RuntimeExecutionPreparationInput => ({
  id: 'rtprep-material',
  requestRefId: 'req-material',
  runId: 'run-material',
  manifestId: 'manifest-material',
  route: 'model_response',
  workspacePath: '/workspace',
  content: 'Explain the runtime.',
  workAreaIds: ['plan'],
  boundFlowIds: [],
  primaryFlowId: 'default',
  providerId: 'openai',
  model: 'gpt-test',
  agentSource: 'team-settings',
  contextRefs: [],
  toolPolicy: { workspaceEdit: 'disabled' },
});

const budgetReport = (): RuntimeExecutionPreparation['budgetReport'] =>
  ({
    usedByKind: {
      workspace_file: 120,
    },
    exceededKinds: [],
  }) as unknown as RuntimeExecutionPreparation['budgetReport'];

const assemblyPreparation = (): RuntimeAssemblyPreparation => ({
  assemblyPlan: {
    id: 'rtprep-material-assembly',
    handoff: undefined,
  } as unknown as RuntimeAssemblyPreparation['assemblyPlan'],
  assembly: {
    planId: 'rtprep-material-assembly',
  } as unknown as RuntimeAssemblyPreparation['assembly'],
  budgetReport: budgetReport(),
});

const manifest = (): RuntimeExecutionPreparation['manifest'] =>
  ({
    id: 'manifest-material',
    runId: 'run-material',
    loadedContext: [],
  }) as unknown as RuntimeExecutionPreparation['manifest'];

const guardrailPreparation = (): RuntimeGuardrailPreparation => ({
  guardrails: [],
  hookDispatchSummaries: [],
});

const inspection = (): RuntimeExecutionPreparation['inspection'] => ({
  status: 'sufficient',
  budget: {
    usedByKind: {},
    exceededKinds: [],
  },
  missingContext: [],
  riskyContext: [],
  misplacedContext: [],
  recommendations: [],
  traceSummary: 'Context sufficient.',
});

const confidencePreparation = (): RuntimeConfidencePreparation => ({
  runtimeTaskProfile: runtimeTaskProfile(),
  confidence: {
    score: 0.91,
    threshold: 0.7,
    decision: 'proceed',
    dimensions: {
      ambiguity: confidenceDimension('ambiguity'),
      domainComplexity: confidenceDimension('domainComplexity'),
      risk: confidenceDimension('risk'),
      contextSufficiency: confidenceDimension('contextSufficiency'),
      executionReadiness: confidenceDimension('executionReadiness'),
      verifiability: confidenceDimension('verifiability'),
    },
    spawnBudget: 1,
    recommendedAgents: [],
    requiredApprovals: [],
    missingContext: [],
    risks: [],
    traceSummary: 'Confidence ready.',
  } as unknown as RuntimeConfidencePreparation['confidence'],
});

const dynamicWorkflowPreparation = (): RuntimeDynamicWorkflowPreparation => ({
  capabilityCards: [],
});

const runtimeTaskProfile = (): RuntimeTaskProfile => ({}) as RuntimeTaskProfile;

const runtimePreparation = (): RuntimePreparation => ({}) as RuntimePreparation;

const RUNTIME_ACCESS_NOW = 2_000_000;

const runtimeAccessPreparer = (): DefaultRuntimeAccessPreparer =>
  new DefaultRuntimeAccessPreparer(
    undefined,
    undefined,
    {
      now: () => new Date(RUNTIME_ACCESS_NOW),
      nowMs: () => RUNTIME_ACCESS_NOW,
    },
  );

const developmentOpenPosture = (
  environment: 'local' | 'test',
  overrides: {
    readonly expiresAt?: number;
  } = {},
) => ({
  mode: 'development_open' as const,
  environment,
  activation: {
    campaignId: 'campaign-runtime-access',
    actor: 'runtime-owner',
    reason: 'strict parity evaluation',
    scopeRefs: ['runtime-access'],
    approvedWorkspaceRoots: ['/workspace'],
    activatedAt: RUNTIME_ACCESS_NOW - 1_000,
    expiresAt: overrides.expiresAt ?? RUNTIME_ACCESS_NOW + 60_000,
    rollbackRef: 'rollback-runtime-access',
  },
});

const runtimeAccess = (): RuntimeExecutionPreparation['runtimeAccess'] => {
  const preparer = runtimeAccessPreparer();
  return preparer.settle({
    runtimeAccess: preparer.preflight(request()),
    guardrails: guardrailPreparation(),
  });
};

const prepareDependencies = (
  options: {
    readonly runtimePreparation?: RuntimePreparation;
    readonly runtimeAccessPreparer?: RuntimeAccessPreparer;
  } = {},
): PrepareRuntimeExecutionDependencies => ({
  contextInspector: { conduct: () => inspection() },
  confidenceEvaluator: { conduct: () => confidencePreparation().confidence },
  taskProfileDeriver: { derive: () => runtimeTaskProfile() },
  policyHookDispatcher: { dispatch: () => ({ hookResults: [], summary: {} }) as never },
  dynamicWorkflowPlanner: {
    conduct: () => ({ id: 'dynamic-plan', nodes: [], edges: [] }) as never,
  },
  dynamicWorkflowMaterializer: {
    conduct: () => dynamicWorkflowPreparation().dynamicWorkflow as never,
  },
  traceProjector: { project: () => [] },
  assemblyPreparer: { prepare: () => assemblyPreparation() },
  guardrailPreparer: { prepare: () => guardrailPreparation() },
  manifestPreparer: { prepare: () => manifest() },
  inspectionPreparer: { prepare: () => inspection() },
  confidencePreparer: { prepare: () => confidencePreparation() },
  dynamicWorkflowPreparer: { prepare: () => dynamicWorkflowPreparation() },
  runtimeAccessPreparer: options.runtimeAccessPreparer ?? runtimeAccessPreparer(),
  runtimePreparationPreparer: { prepare: () => options.runtimePreparation ?? runtimePreparation() },
});

const confidenceDimension = (
  id:
    | 'ambiguity'
    | 'domainComplexity'
    | 'risk'
    | 'contextSufficiency'
    | 'executionReadiness'
    | 'verifiability',
) => ({
  id,
  score: 0.9,
  weight: 0.1,
  reasons: [],
});
