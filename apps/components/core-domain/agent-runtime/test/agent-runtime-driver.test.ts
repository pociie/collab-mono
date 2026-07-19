import { describe, expect, it } from 'vitest';
import {
  contextAssemblyManifestProjection,
} from '../application/chat-runtime-assembly.js';
import {
  createContextAssemblyPlan,
} from '../composition/context-assembly.js';
import {
  chatRuntimeRouteOf,
} from '../application/chat-runtime-policy.js';
import {
  createChatRuntimeManifestSnapshot,
} from '../application/chat-runtime-manifest.js';
import {
  collectRuntimeDriverResult,
  createDefaultRuntimeDriverSessionCollaborators,
  type RuntimeDriverInitialEventProjector,
  type RuntimeDriverResultCollector,
  DefaultRuntimeDriverToolProjector,
  type RuntimeDriverToolProjectionInputAssembly,
  DefaultWorkflowAIEventRuntimeProjector,
  DefaultRuntimeDriverInitialEventProjector,
  DefaultRuntimeDriverResultCollector,
  projectRuntimeDriverTools,
  RuntimeDriverOutputProjector,
  type RuntimeDriverResultCollectionInput,
  runtimeDriverInitialEvents,
  runtimeOutputFromText,
  type RuntimeDriverToolProjector,
  workflowAIStreamEventToRuntimeEvent,
} from '../application/runtime-driver-session.js';
import {
  createDynamicWorkflowEvidenceCompiler,
  DefaultDynamicWorkflowEvidenceInputAssembler,
  WorkspaceEditPlanningRule,
  type DynamicWorkflowEvidenceInputAssembly,
  type DynamicWorkflowEvidenceRule,
} from '../application/dynamic-workflow-evidence-compiler.js';
import {
  dynamicWorkflowExpectedOutputOf,
} from '../application/dynamic-workflow-expected-output.js';
import {
  RuntimeAgentOutputRecord,
  runtimeOutputContractOf,
} from '../domain/runtime-session/index.js';
import type {
  WorkflowAIClient,
} from '../application/ports/outbound/workflow-ai-client.js';
import {
  WorkspaceEditPlanningRoleNeedPolicy,
} from '../domain/confidence/index.js';
import {
  dynamicWorkflowRoleNeedOf,
} from '../domain/confidence/runtime-task-profile.js';
import type {
  AgentRuntimeDriver,
  AgentRuntimeDriverExecutionInput,
} from '../application/ports/outbound/agent-runtime-driver.js';
import {
  AgentRuntimeDriverBuilderRegistry,
  createDefaultAgentRuntimeDriverBuilder,
  createAgentRuntimeDriverForModel,
  type RuntimeSurfaceDriverBuilder,
} from '../adapters/outbound/model-execution/agent-runtime-driver-factory.js';
import {
  createWorkflowAIClientForModel,
} from '../adapters/outbound/model-execution/workflow-ai-client-factory.js';
import {
  LocalCliAgentRuntimeDriver,
} from '../adapters/outbound/model-execution/local-cli-agent-runtime-driver.js';
import {
  runtimeModelAdapters,
} from '../composition/runtime-model-adapters.js';

const runtimeDriverExecutionFixture = (id: string): AgentRuntimeDriverExecutionInput => {
  const assemblyPlan = createContextAssemblyPlan({
    id: `assembly-${id}`,
    requestRefId: `req-${id}`,
    route: 'model_response',
    content: 'hello',
    workAreaIds: [],
    boundFlowIds: [],
    primaryFlowId: 'default',
    contextRefs: [],
    toolPolicy: { workspaceEdit: 'disabled' },
  });
  const manifest = createChatRuntimeManifestSnapshot({
    id: `manifest-${id}`,
    runId: `run-${id}`,
    providerId: 'openai',
    model: 'gpt-test',
    toolPolicy: { workspaceEdit: 'disabled' },
    contextRefs: [],
    assembly: contextAssemblyManifestProjection(assemblyPlan),
  });

  return {
    runId: `run-${id}`,
    requestRefId: `req-${id}`,
    route: 'model_response',
    instruction: 'hello',
    history: [{ role: 'user', content: 'hello' }],
    manifest,
    assemblyPlan,
    toolPolicy: { workspaceEdit: 'disabled' },
    outputContract: { kind: 'text', summary: 'text response' },
    selection: {
      surface: 'local_cli',
      modelProviderId: 'openai',
      model: 'gpt-test',
      fallbackSurfaces: [],
      reason: 'test selection',
    },
  };
};

async function* emptyRuntimeDriverEvents() {}

describe('agent runtime driver', () => {
  it('collects runtime driver stream output through a shared session result collector', async () => {
    async function* events() {
      yield { type: 'text_delta' as const, text: 'hello' };
      yield { type: 'output_created' as const, output: { kind: 'text' as const, content: 'hello' } };
    }

    await expect(collectRuntimeDriverResult({
      runId: 'run-session-1',
      surface: 'local_cli',
      events: events(),
    })).resolves.toMatchObject({
      runId: 'run-session-1',
      surface: 'local_cli',
      output: {
        kind: 'text',
        content: 'hello',
      },
      events: [
        expect.objectContaining({ type: 'text_delta' }),
        expect.objectContaining({ type: 'output_created' }),
      ],
    });
  });

  it('allows runtime driver compatibility helpers to use injected collaborators', async () => {
    const execution = runtimeDriverExecutionFixture('helper-collaborators');
    const toolProjection = {
      kind: 'runtime-tool-projection' as const,
      surface: 'local_cli' as const,
      planId: 'projection-helper',
      skills: [],
      mcps: [],
      nativeTools: [],
      requiredApprovals: [],
      environment: {},
    };
    const toolProjector: RuntimeDriverToolProjector = {
      project(input) {
        expect(input.execution.runId).toBe('run-helper-collaborators');
        expect(input.surface).toBe('local_cli');
        return toolProjection;
      },
    };
    const initialEventProjector: RuntimeDriverInitialEventProjector = {
      project(input) {
        expect(input.toolProjection.planId).toBe('projection-helper');
        return [{ type: 'driver_selected', surface: input.surface, reason: 'injected' }];
      },
    };
    const outputProjector = new RuntimeDriverOutputProjector();
    const eventProjector = new DefaultWorkflowAIEventRuntimeProjector(outputProjector);
    const resultCollector: RuntimeDriverResultCollector = {
      async collect(input) {
        return {
          runId: input.runId,
          surface: input.surface,
          output: outputProjector.empty(),
          events: [],
        };
      },
    };

    expect(projectRuntimeDriverTools(execution, 'local_cli', toolProjector)).toBe(toolProjection);
    expect(runtimeDriverInitialEvents(
      execution,
      'local_cli',
      toolProjection,
      initialEventProjector,
    )).toEqual([{ type: 'driver_selected', surface: 'local_cli', reason: 'injected' }]);
    expect(runtimeOutputFromText(execution, 'hello', outputProjector)).toEqual({
      kind: 'text',
      content: 'hello',
      summary: 'text response',
    });
    expect(workflowAIStreamEventToRuntimeEvent(
      { type: 'completed', text: 'hello' },
      execution,
      eventProjector,
    )).toMatchObject({
      type: 'output_created',
      output: {
        kind: 'text',
        content: 'hello',
      },
    });
    await expect(collectRuntimeDriverResult({
      runId: 'run-helper',
      surface: 'local_cli',
      events: emptyRuntimeDriverEvents(),
    }, resultCollector)).resolves.toMatchObject({
      runId: 'run-helper',
      surface: 'local_cli',
      output: {
        kind: 'text',
        content: '',
      },
    });
  });

  it('projects runtime driver tools through an injected projection input assembler', () => {
    const execution = runtimeDriverExecutionFixture('tool-input-assembler');
    const received: unknown[] = [];
    const inputAssembler: RuntimeDriverToolProjectionInputAssembly = {
      assemble(input) {
        received.push(input);
        return {
          surface: 'workflow_ai_client',
          assemblyPlan: input.execution.assemblyPlan,
          manifest: input.execution.manifest,
          toolPolicy: input.execution.toolPolicy,
          runtimeSandbox: input.execution.runtimeSandbox,
        };
      },
    };

    const projection = new DefaultRuntimeDriverToolProjector(inputAssembler).project({
      execution,
      surface: 'local_cli',
    });

    expect(received).toEqual([expect.objectContaining({
      execution: expect.objectContaining({ runId: 'run-tool-input-assembler' }),
      surface: 'local_cli',
    })]);
    expect(projection.surface).toBe('workflow_ai_client');
    expect(projection.planId).toBe('assembly-tool-input-assembler');
  });

  it('uses an empty runtime output when a driver stream has no output event', async () => {
    async function* events() {
      yield { type: 'model_started' as const, providerId: 'openai', model: 'gpt-test' };
    }

    await expect(new DefaultRuntimeDriverResultCollector().collect({
      runId: 'run-empty-output',
      surface: 'openai_agents_sdk',
      events: events(),
    })).resolves.toMatchObject({
      runId: 'run-empty-output',
      surface: 'openai_agents_sdk',
      output: {
        kind: 'text',
        content: '',
        summary: 'No runtime output was produced.',
      },
      events: [
        expect.objectContaining({ type: 'model_started' }),
      ],
    });
  });

  it('collects runtime driver results without sharing mutable event output payloads', async () => {
    async function* events() {
      const output = {
        kind: 'structured' as const,
        value: {
          files: ['README.md'],
          reviewedAt: new Date('2026-06-29T00:00:00.000Z'),
        },
        summary: 'structured output',
      };
      const event = { type: 'output_created' as const, output };
      yield event;

      output.value.files.push('mutated-after-yield');
      output.value.reviewedAt.setUTCFullYear(2030);
    }

    const result = await collectRuntimeDriverResult({
      runId: 'run-isolated-output',
      surface: 'local_cli',
      events: events(),
    });
    const output = result.output as {
      kind: 'structured';
      value: {
        files: string[];
        reviewedAt: Date;
      };
    };
    const eventOutput = result.events[0]?.type === 'output_created'
      ? result.events[0].output as {
          kind: 'structured';
          value: {
            files: string[];
            reviewedAt: Date;
          };
        }
      : undefined;

    expect(output.value.files).toEqual(['README.md']);
    expect(output.value.reviewedAt.toISOString()).toBe('2026-06-29T00:00:00.000Z');
    expect(eventOutput?.value.files).toEqual(['README.md']);
    expect(eventOutput?.value.reviewedAt.toISOString()).toBe('2026-06-29T00:00:00.000Z');

    eventOutput?.value.files.push('mutated-event-result');
    eventOutput?.value.reviewedAt.setUTCFullYear(2031);

    expect(output.value.files).toEqual(['README.md']);
    expect(output.value.reviewedAt.toISOString()).toBe('2026-06-29T00:00:00.000Z');
  });

  it('describes runtime driver output as an isolated domain record', () => {
    const source = {
      kind: 'structured' as const,
      value: {
        files: ['README.md'],
        createdAt: new Date('2026-06-29T00:00:00.000Z'),
      },
      summary: 'structured output',
    };
    const record = RuntimeAgentOutputRecord.from(source);

    source.value.files.push('mutated-source');
    source.value.createdAt.setUTCFullYear(2030);

    const firstRead = record.output();
    if (firstRead.kind !== 'structured') {
      throw new Error('Expected structured output.');
    }
    (firstRead.value as { files: string[]; createdAt: Date }).files.push('mutated-read');
    (firstRead.value as { files: string[]; createdAt: Date }).createdAt.setUTCFullYear(2031);

    const secondRead = record.output();
    expect(secondRead.kind).toBe('structured');
    if (secondRead.kind !== 'structured') {
      throw new Error('Expected structured output.');
    }
    expect((secondRead.value as { files: string[] }).files).toEqual(['README.md']);
    expect((secondRead.value as { createdAt: Date }).createdAt.toISOString()).toBe('2026-06-29T00:00:00.000Z');
  });

  it('projects initial runtime driver events through an observation projector', () => {
    const assemblyPlan = createContextAssemblyPlan({
      id: 'assembly-initial-events',
      requestRefId: 'req-initial-events',
      route: 'model_response',
      content: 'hello',
      workAreaIds: [],
      boundFlowIds: [],
      primaryFlowId: 'default',
      contextRefs: [],
      toolPolicy: { workspaceEdit: 'disabled' },
    });
    const manifest = createChatRuntimeManifestSnapshot({
      id: 'manifest-initial-events',
      runId: 'run-initial-events',
      providerId: 'openai',
      model: 'gpt-test',
      toolPolicy: { workspaceEdit: 'disabled' },
      contextRefs: [],
      assembly: contextAssemblyManifestProjection(assemblyPlan),
    });
    const toolProjection = {
      kind: 'runtime-tool-projection' as const,
      surface: 'local_cli' as const,
      planId: assemblyPlan.id,
      skills: [],
      mcps: [],
      nativeTools: [],
      requiredApprovals: [],
      environment: {},
    };
    const execution = {
      runId: 'run-initial-events',
      requestRefId: 'req-initial-events',
      route: 'model_response' as const,
      instruction: 'hello',
      history: [{ role: 'user' as const, content: 'hello' }],
      manifest,
      assemblyPlan,
      toolPolicy: { workspaceEdit: 'disabled' as const },
      outputContract: { kind: 'text' as const },
      handoffReloadPlan: {
        requestIds: ['reload-1'],
        includeRefIds: [],
        excludeRefIds: [],
        requiredContextKinds: [],
        requiresOperatorReview: false,
      },
      selection: {
        surface: 'local_cli' as const,
        modelProviderId: 'openai',
        model: 'gpt-test',
        fallbackSurfaces: [],
        reason: 'test selection',
      },
    };
    const events = new DefaultRuntimeDriverInitialEventProjector().project({
      surface: 'local_cli',
      toolProjection,
      execution,
    });

    expect(events).toEqual([
      expect.objectContaining({ type: 'driver_selected', surface: 'local_cli' }),
      expect.objectContaining({ type: 'runtime_manifest_snapshot' }),
      expect.objectContaining({ type: 'context_assembly' }),
      expect.objectContaining({ type: 'runtime_tools_projected' }),
      expect.objectContaining({
        type: 'handoff_reload_deferred',
        reason: 'handoff package was not materialized for this runtime route',
      }),
    ]);

    const emptyReloadEvents = new DefaultRuntimeDriverInitialEventProjector().project({
      surface: 'local_cli',
      toolProjection,
      execution: {
        ...execution,
        handoffReloadPlan: {
          requestIds: [],
          includeRefIds: [],
          excludeRefIds: [],
          requiredContextKinds: [],
          requiresOperatorReview: false,
        },
      },
    });

    expect(emptyReloadEvents.map(event => event.type)).not.toContain('handoff_reload_deferred');
  });

  it('adds a driver-facing dynamic workflow diagnostic without exposing capability refs', () => {
    const execution = runtimeDriverExecutionFixture('dynamic-diagnostic');
    const events = new DefaultRuntimeDriverInitialEventProjector().project({
      surface: 'local_cli',
      toolProjection: {
        kind: 'runtime-tool-projection',
        surface: 'local_cli',
        planId: 'assembly-dynamic-diagnostic',
        skills: [],
        mcps: [],
        nativeTools: [],
        requiredApprovals: [],
        environment: {},
      },
      execution: {
        ...execution,
        dynamicWorkflow: {
          id: 'dynwfmat-diagnostic',
          workflowPlanId: 'dynwf-plan-diagnostic',
          status: 'materialized',
          nodes: [{
            nodeId: 'node-review',
            tier: 'personal',
            role: 'reviewer',
            label: 'Reviewer',
            purpose: 'Review plan',
            instruction: 'Review the plan.',
            expectedOutput: 'risk_review',
            requiredContextKinds: ['workspace_file'],
            source: 'registered-agent',
          }],
          edges: [],
          validation: {
            status: 'warning',
            findings: [{
              code: 'approval_required',
              severity: 'warning',
              message: 'approval required',
            }],
            acceptedNodeIds: ['node-review'],
            blockedNodeIds: [],
          },
        },
      },
    });

    expect(events).toEqual(expect.arrayContaining([
      {
        type: 'model_trace',
        label: 'dynamic_workflow_diagnostic',
        detail: {
          workflowPlanId: 'dynwf-plan-diagnostic',
          workflowId: 'dynwfmat-diagnostic',
          status: 'materialized',
          nodeCount: 1,
          edgeCount: 0,
          validationStatus: 'warning',
          findingCount: 1,
        },
      },
    ]));
  });

  it('adds a count-only skill package driver diagnostic without approving grants or hooks', () => {
    const execution = runtimeDriverExecutionFixture('skill-package-diagnostic');
    const events = new DefaultRuntimeDriverInitialEventProjector().project({
      surface: 'local_cli',
      toolProjection: {
        kind: 'runtime-tool-projection',
        surface: 'local_cli',
        planId: 'assembly-skill-package-diagnostic',
        skills: [],
        mcps: [],
        nativeTools: [],
        requiredApprovals: [],
        environment: {},
      },
      execution: {
        ...execution,
        dynamicWorkflow: {
          id: 'dynwfmat-skill-package',
          workflowPlanId: 'dynwf-plan-skill-package',
          status: 'materialized',
          nodes: [],
          edges: [],
          validation: {
            status: 'valid',
            findings: [],
            acceptedNodeIds: [],
            blockedNodeIds: [],
          },
        },
        dynamicWorkflowCapabilityCards: [{
          id: 'reviewer',
          name: 'Reviewer',
          tier: 'personal',
          scope: [],
          skills: [],
          mcps: [],
          assistantHooks: [],
          skillRefs: [{
            name: 'private-review-skill',
            packageRef: 'pkg-secret',
            descriptorPath: 'skills/private-review/SKILL.md',
            selection: { priority: 1 },
          }],
          preferredRoutes: [],
          outputKinds: [],
        }],
      },
    });

    expect(events).toEqual(expect.arrayContaining([
      {
        type: 'model_trace',
        label: 'artifact_skill_package_diagnostic',
        detail: {
          workflowPlanId: 'dynwf-plan-skill-package',
          workflowId: 'dynwfmat-skill-package',
          capabilityCardCount: 1,
          skillPackageRefCount: 1,
          skillPackageDescriptorPathCount: 1,
          selectedSkillPackageRefCount: 1,
          toolGrantPolicyDecision: 'not_selected',
          hookLoadingDecision: 'not_selected',
        },
      },
    ]));
    expect(JSON.stringify(events)).not.toContain('pkg-secret');
    expect(JSON.stringify(events)).not.toContain('private-review-skill');
  });

  it('projects runtime output and workflow client stream events through application projectors', () => {
    const assemblyPlan = createContextAssemblyPlan({
      id: 'assembly-event-projector',
      requestRefId: 'req-event-projector',
      route: 'workspace_edit_plan',
      content: 'plan',
      workAreaIds: [],
      boundFlowIds: [],
      primaryFlowId: 'default',
      contextRefs: [],
      toolPolicy: { workspaceEdit: 'proposalOnly' },
    });
    const manifest = createChatRuntimeManifestSnapshot({
      id: 'manifest-event-projector',
      runId: 'run-event-projector',
      providerId: 'openai',
      model: 'gpt-test',
      toolPolicy: { workspaceEdit: 'proposalOnly' },
      contextRefs: [],
      assembly: contextAssemblyManifestProjection(assemblyPlan),
    });
    const execution = {
      runId: 'run-event-projector',
      requestRefId: 'req-event-projector',
      route: 'workspace_edit_plan' as const,
      instruction: 'plan',
      history: [{ role: 'user' as const, content: 'plan' }],
      manifest,
      assemblyPlan,
      toolPolicy: { workspaceEdit: 'proposalOnly' as const },
      outputContract: { kind: 'workspace_edit_plan' as const, requiresApproval: true as const },
      selection: {
        surface: 'local_cli' as const,
        modelProviderId: 'openai',
        model: 'gpt-test',
        fallbackSurfaces: [],
        reason: 'test selection',
      },
    };

    expect(new RuntimeDriverOutputProjector().fromText(execution, 'edit plan')).toEqual({
      kind: 'workspace_edit_plan',
      value: 'edit plan',
      summary: 'workspace edit plan',
      requiresApproval: true,
    });

    expect(new DefaultWorkflowAIEventRuntimeProjector().fromStreamEvent({
      event: { type: 'completed', text: 'edit plan' },
      execution,
    })).toEqual({
      type: 'output_created',
      output: {
        kind: 'workspace_edit_plan',
        value: 'edit plan',
        summary: 'workspace edit plan',
        requiresApproval: true,
      },
    });
  });

  it('keeps route and workflow role decisions behind domain behavior objects', () => {
    const workspaceRoute = chatRuntimeRouteOf('workspace_edit_plan');
    expect(workspaceRoute.requestedWorkAreas('edit the app')).toEqual(['front', 'back']);
    expect(workspaceRoute.requirement().snapshot()).toEqual({
      route: 'workspace_edit_plan',
      requiresWorkspaceRoot: true,
      requiresWorkspaceEditApprovalHook: true,
      producesWorkspaceEditPlan: true,
      requiredCapabilities: ['workspace.edit.proposal', 'implementation.plan'],
    });
    expect(workspaceRoute.producesWorkspaceEditPlan()).toBe(true);
    expect(workspaceRoute.outputContract()).toEqual({
      kind: 'workspace_edit_plan',
      schemaName: 'WORKSPACE_EDIT_PLAN_SCHEMA',
      requiresVerification: true,
    });

    const roleNeed = dynamicWorkflowRoleNeedOf({
      role: 'risk_reviewer',
      reason: 'risk evidence is low',
      evidenceIds: ['confidence.risk.low'],
      expectedOutput: 'risk_review',
      requiredCapabilities: ['risk.review'],
      requiredContextKinds: ['git_diff'],
      priority: 'required',
    });
    expect(roleNeed.purposeWithEvidenceReason()).toContain('독립적으로 검토합니다.');
    expect(roleNeed.purposeWithEvidenceReason()).toContain('risk evidence is low');
    expect(roleNeed.requiredContextKinds).toEqual(['git_diff']);

    const dto = roleNeed.toDto();
    (dto.requiredContextKinds as string[]).push('mutated');
    (dto.requiredCapabilities as string[]).push('mutated.capability');
    (dto.evidenceIds as string[]).push('mutated.evidence');

    expect(roleNeed.requiredContextKinds).toEqual(['git_diff']);
    expect(roleNeed.toDto()).toMatchObject({
      evidenceIds: ['confidence.risk.low'],
      requiredCapabilities: ['risk.review'],
      requiredContextKinds: ['git_diff'],
    });

    expect(dynamicWorkflowExpectedOutputOf('test_plan').companionInstruction()).toContain('테스트 계획');
  });

  it('compiles dynamic workflow role needs through injectable evidence rules', () => {
    const customRule: DynamicWorkflowEvidenceRule = {
      evaluate() {
        return [{
          role: 'context_scout',
          reason: 'custom evidence requested context scout',
          evidenceIds: ['custom.context'],
          expectedOutput: 'context_request',
          requiredCapabilities: ['context.retrieve'],
          requiredContextKinds: ['mission_doc'],
          priority: 'required',
        }];
      },
    };
    const rules = [customRule];
    const compiler = createDynamicWorkflowEvidenceCompiler({ rules });
    rules.length = 0;
    const dimension = (id: 'ambiguity' | 'domainComplexity' | 'risk' | 'contextSufficiency' | 'executionReadiness' | 'verifiability') => ({
      id,
      score: 0.9,
      weight: 1,
      reasons: [],
    });

    expect(compiler.compile({
      route: 'model_response',
      outputContract: { kind: 'text', requiresVerification: false },
      confidence: {
        score: 0.9,
        threshold: 0.75,
        decision: 'single_agent',
        dimensions: {
          ambiguity: dimension('ambiguity'),
          domainComplexity: dimension('domainComplexity'),
          risk: dimension('risk'),
          contextSufficiency: dimension('contextSufficiency'),
          executionReadiness: dimension('executionReadiness'),
          verifiability: dimension('verifiability'),
        },
        spawnBudget: 1,
        recommendedAgents: [],
        requiredApprovals: [],
        missingContext: [],
        risks: [],
        traceSummary: 'test',
      },
    })).toEqual([
      expect.objectContaining({
        role: 'context_scout',
        priority: 'required',
        evidenceIds: ['custom.context'],
      }),
    ]);
  });

  it('uses an injected evidence input assembler when compiling dynamic workflow role needs', () => {
    const received: unknown[] = [];
    const defaultAssembler = new DefaultDynamicWorkflowEvidenceInputAssembler();
    const suppliedWorkflowEvidence = {
      needEvidence: () => ({
        snapshot: () => ({
          confidenceEvidence: {
            overallScore: 0.1,
            riskScore: 0.1,
          },
          hasRuntimeTaskProfile: false,
        }),
      }),
    } as never;
    const evidenceInputAssembler: DynamicWorkflowEvidenceInputAssembly = {
      assemble(input) {
        received.push({ route: input.route, hasWorkflowEvidence: input.workflowEvidence !== undefined });
        return defaultAssembler.assemble({
          ...input,
          workflowEvidence: suppliedWorkflowEvidence,
        });
      },
    };
    const customRule: DynamicWorkflowEvidenceRule = {
      evaluate(input) {
        return [{
          role: 'risk_reviewer',
          reason: input.workflowEvidence === suppliedWorkflowEvidence
            ? 'assembler supplied workflow evidence'
            : 'missing evidence',
          evidenceIds: ['assembler.risk'],
          expectedOutput: 'risk_review',
          requiredCapabilities: ['risk.review'],
          requiredContextKinds: ['git_diff'],
          priority: 'required',
        }];
      },
    };
    const compiler = createDynamicWorkflowEvidenceCompiler({
      rules: [customRule],
      evidenceInputAssembler,
    });
    const dimension = (id: 'ambiguity' | 'domainComplexity' | 'risk' | 'contextSufficiency' | 'executionReadiness' | 'verifiability') => ({
      id,
      score: 0.9,
      weight: 1,
      reasons: [],
    });

    const needs = compiler.compile({
      route: 'model_response',
      outputContract: { kind: 'text', requiresVerification: false },
      confidence: {
        score: 0.9,
        threshold: 0.75,
        decision: 'single_agent',
        dimensions: {
          ambiguity: dimension('ambiguity'),
          domainComplexity: dimension('domainComplexity'),
          risk: dimension('risk'),
          contextSufficiency: dimension('contextSufficiency'),
          executionReadiness: dimension('executionReadiness'),
          verifiability: dimension('verifiability'),
        },
        spawnBudget: 1,
        recommendedAgents: [],
        requiredApprovals: [],
        missingContext: [],
        risks: [],
        traceSummary: 'test',
      },
    });

    expect(received).toEqual([{ route: 'model_response', hasWorkflowEvidence: false }]);
    expect(needs).toEqual([expect.objectContaining({
      role: 'risk_reviewer',
      reason: 'assembler supplied workflow evidence',
    })]);
  });

  it('lets dynamic workflow evidence rules use an injected route requirement source', () => {
    const receivedRoutes: string[] = [];
    const compiler = createDynamicWorkflowEvidenceCompiler({
      rules: [
        new WorkspaceEditPlanningRule(
          new WorkspaceEditPlanningRoleNeedPolicy(),
          {
            requirementFor(input) {
              receivedRoutes.push(input.route);
              return chatRuntimeRouteOf('workspace_edit_plan').requirement();
            },
          },
        ),
      ],
    });
    const dimension = (id: 'ambiguity' | 'domainComplexity' | 'risk' | 'contextSufficiency' | 'executionReadiness' | 'verifiability') => ({
      id,
      score: 0.9,
      weight: 1,
      reasons: [],
    });

    const needs = compiler.compile({
      route: 'status_query',
      outputContract: { kind: 'workspace_edit_plan', requiresVerification: true },
      confidence: {
        score: 0.9,
        threshold: 0.75,
        decision: 'single_agent',
        dimensions: {
          ambiguity: dimension('ambiguity'),
          domainComplexity: dimension('domainComplexity'),
          risk: dimension('risk'),
          contextSufficiency: dimension('contextSufficiency'),
          executionReadiness: dimension('executionReadiness'),
          verifiability: dimension('verifiability'),
        },
        spawnBudget: 1,
        recommendedAgents: [],
        requiredApprovals: [],
        missingContext: [],
        risks: [],
        traceSummary: 'route source injection',
      },
    });

    expect(receivedRoutes).toEqual(['status_query']);
    expect(needs).toEqual([expect.objectContaining({
      role: 'implementation_planner',
      evidenceIds: ['route.workspace_edit_plan'],
    })]);
  });

  it('expresses runtime output contracts as polymorphic behavior objects', () => {
    const text = runtimeOutputContractOf({ kind: 'text', summary: 'plain answer' });
    expect(text.requiresStructuredGeneration()).toBe(false);
    expect(text.workflowExpectedOutput()).toBe('final_answer');
    expect(text.outputFromText('done')).toEqual({
      kind: 'text',
      content: 'done',
      summary: 'plain answer',
    });

    const structured = runtimeOutputContractOf({
      kind: 'structured',
      schemaName: 'TEST_SCHEMA',
      schema: { type: 'object', properties: { ok: { type: 'boolean' } } },
    });
    expect(structured.requiresStructuredGeneration()).toBe(true);
    expect(structured.promptFor('USER: test')).toContain('Return only one valid JSON object');
    expect(structured.outputFromStructuredValue({ ok: true })).toEqual({
      kind: 'structured',
      value: { ok: true },
      summary: 'TEST_SCHEMA',
    });

    const workspaceEdit = runtimeOutputContractOf({ kind: 'workspace_edit_plan', requiresApproval: true });
    expect(workspaceEdit.requiresHumanApproval()).toBe(true);
    expect(workspaceEdit.requiresVerification()).toBe(true);
    expect(workspaceEdit.workflowExpectedOutput()).toBe('workspace_edit_plan');
    expect(workspaceEdit.outputFromText('plan')).toEqual({
      kind: 'workspace_edit_plan',
      value: 'plan',
      summary: 'workspace edit plan',
      requiresApproval: true,
    });
  });

  it('normalizes a local CLI workflow client into runtime driver events', async () => {
    const client: WorkflowAIClient = {
      async generateStructured<T>() {
        return { ok: true } as T;
      },
      async generateText() {
        return 'completed text';
      },
      async *streamText() {
        yield { type: 'started' };
        yield { type: 'trace_event', event: { type: 'tool', toolName: 'read_file', status: 'running' } };
        yield { type: 'reasoning_summary_delta', text: 'checking context' };
        yield { type: 'text_delta', text: 'hello' };
        yield { type: 'completed', text: 'hello world' };
      },
    };
    const assemblyPlan = createContextAssemblyPlan({
      id: 'assembly-driver-1',
      requestRefId: 'req-driver-1',
      route: 'model_response',
      content: 'hello',
      workAreaIds: ['general'],
      boundFlowIds: [],
      primaryFlowId: 'general',
      agent: {
        id: 'assistant',
        name: 'Assistant',
        tier: 'team',
      },
      contextRefs: [],
      toolPolicy: { workspaceEdit: 'disabled' },
    });
    const manifest = createChatRuntimeManifestSnapshot({
      id: 'manifest-driver-1',
      runId: 'run-driver-1',
      providerId: 'openai',
      model: 'gpt-test',
      toolPolicy: { workspaceEdit: 'disabled' },
      agent: {
        id: 'assistant',
        name: 'Assistant',
        tier: 'team',
      },
      contextRefs: [],
      assembly: contextAssemblyManifestProjection(assemblyPlan),
    });
    const driver = new LocalCliAgentRuntimeDriver({ client });
    const result = await driver.run({
      runId: 'run-driver-1',
      requestRefId: 'req-driver-1',
      route: 'model_response',
      instruction: 'hello',
      history: [{ role: 'user', content: 'hello' }],
      manifest,
      assemblyPlan,
      toolPolicy: { workspaceEdit: 'disabled' },
      outputContract: { kind: 'text' },
      selection: {
        surface: 'local_cli',
        modelProviderId: 'openai',
        model: 'gpt-test',
        fallbackSurfaces: [],
        reason: 'test',
      },
    });

    expect(result).toMatchObject({
      runId: 'run-driver-1',
      surface: 'local_cli',
      output: {
        kind: 'text',
        content: 'hello world',
      },
    });
    expect(result.events).toEqual(expect.arrayContaining([
      expect.objectContaining({ type: 'driver_selected', surface: 'local_cli' }),
      expect.objectContaining({ type: 'runtime_manifest_snapshot' }),
      expect.objectContaining({ type: 'context_assembly' }),
      expect.objectContaining({ type: 'model_started', providerId: 'openai', model: 'gpt-test' }),
      expect.objectContaining({ type: 'tool_call', toolName: 'read_file', status: 'running' }),
      expect.objectContaining({ type: 'reasoning_delta', text: 'checking context' }),
      expect.objectContaining({ type: 'text_delta', text: 'hello' }),
      expect.objectContaining({ type: 'output_created' }),
    ]));
  });

  it('lets concrete runtime drivers delegate result collection to injected collaborators', async () => {
    const assemblyPlan = createContextAssemblyPlan({
      id: 'assembly-driver-collaborator',
      requestRefId: 'req-driver-collaborator',
      route: 'model_response',
      content: 'hello',
      workAreaIds: [],
      boundFlowIds: [],
      primaryFlowId: 'default',
      contextRefs: [],
      toolPolicy: { workspaceEdit: 'disabled' },
    });
    const manifest = createChatRuntimeManifestSnapshot({
      id: 'manifest-driver-collaborator',
      runId: 'run-driver-collaborator',
      providerId: 'openai',
      model: 'gpt-test',
      toolPolicy: { workspaceEdit: 'disabled' },
      contextRefs: [],
      assembly: contextAssemblyManifestProjection(assemblyPlan),
    });
    const collected: string[] = [];
    const driver = new LocalCliAgentRuntimeDriver({
      client: {
        async generateStructured<T>() {
          return {} as T;
        },
        async generateText() {
          return 'unused';
        },
      },
      resultCollector: {
        async collect(input) {
          collected.push(`${input.runId}:${input.surface}`);
          return {
            runId: input.runId,
            surface: input.surface,
            output: { kind: 'text', content: 'collected by injected collaborator' },
            events: [],
          };
        },
      },
    });

    await expect(driver.run({
      runId: 'run-driver-collaborator',
      requestRefId: 'req-driver-collaborator',
      route: 'model_response',
      instruction: 'hello',
      history: [{ role: 'user', content: 'hello' }],
      manifest,
      assemblyPlan,
      toolPolicy: { workspaceEdit: 'disabled' },
      outputContract: { kind: 'text' },
      selection: {
        surface: 'local_cli',
        modelProviderId: 'openai',
        model: 'gpt-test',
        fallbackSurfaces: [],
        reason: 'test',
      },
    })).resolves.toMatchObject({
      output: {
        content: 'collected by injected collaborator',
      },
    });
    expect(collected).toEqual(['run-driver-collaborator:local_cli']);
  });

  it('lets concrete runtime drivers delegate tool projection to injected collaborators', async () => {
    const assemblyPlan = createContextAssemblyPlan({
      id: 'assembly-tool-projector',
      requestRefId: 'req-tool-projector',
      route: 'model_response',
      content: 'hello',
      workAreaIds: [],
      boundFlowIds: [],
      primaryFlowId: 'default',
      contextRefs: [],
      toolPolicy: { workspaceEdit: 'disabled' },
    });
    const manifest = createChatRuntimeManifestSnapshot({
      id: 'manifest-tool-projector',
      runId: 'run-tool-projector',
      providerId: 'openai',
      model: 'gpt-test',
      toolPolicy: { workspaceEdit: 'disabled' },
      contextRefs: [],
      assembly: contextAssemblyManifestProjection(assemblyPlan),
    });
    const projectedSurfaces: string[] = [];
    const driver = new LocalCliAgentRuntimeDriver({
      client: {
        async generateStructured<T>() {
          return {} as T;
        },
        async generateText() {
          return 'hello';
        },
      },
      toolProjector: {
        project(input) {
          projectedSurfaces.push(input.surface);
          return {
            kind: 'runtime-tool-projection',
            surface: input.surface,
            planId: input.execution.assemblyPlan.id,
            skills: [],
            mcps: [],
            nativeTools: [],
            requiredApprovals: [],
            environment: {},
          };
        },
      },
    });

    const events = [];
    for await (const event of driver.stream({
      runId: 'run-tool-projector',
      requestRefId: 'req-tool-projector',
      route: 'model_response',
      instruction: 'hello',
      history: [{ role: 'user', content: 'hello' }],
      manifest,
      assemblyPlan,
      toolPolicy: { workspaceEdit: 'disabled' },
      outputContract: { kind: 'text' },
      selection: {
        surface: 'local_cli',
        modelProviderId: 'openai',
        model: 'gpt-test',
        fallbackSurfaces: [],
        reason: 'test',
      },
    })) {
      events.push(event);
    }

    expect(projectedSurfaces).toEqual(['local_cli']);
    expect(events).toEqual(expect.arrayContaining([
      expect.objectContaining({
        type: 'runtime_tools_projected',
        projection: expect.objectContaining({ planId: 'assembly-tool-projector' }),
      }),
    ]));
  });

  it('creates runtime drivers only for local CLI model connections', () => {
    const cliCreation = createAgentRuntimeDriverForModel({
      providers: [{ id: 'openai', kind: 'openai', models: ['gpt-test'] }],
      credentials: [{ providerId: 'openai', connectionMethod: 'cli', authenticated: true }],
    });
    expect(cliCreation).toMatchObject({
      ok: true,
      selection: {
        surface: 'local_cli',
      },
    });

    const apiCreation = createWorkflowAIClientForModel({
      providers: [{ id: 'openai', kind: 'openai', models: ['gpt-test'] }],
      credentials: [{ providerId: 'openai', connectionMethod: 'apiKey', apiKey: 'test-key' }],
    });
    expect(apiCreation).toMatchObject({
      ok: true,
      config: {
        providerId: 'openai',
        model: 'gpt-test',
      },
    });
  });

  it('selects SDK runtime drivers for non-CLI execution surfaces', () => {
    const openAiCreation = createAgentRuntimeDriverForModel({
      providers: [{ id: 'openai', kind: 'openai', models: ['gpt-test'] }],
      credentials: [{ providerId: 'openai', connectionMethod: 'apiKey', apiKey: 'test-key' }],
      requiresNativeHandoff: true,
    });
    expect(openAiCreation).toMatchObject({
      ok: true,
      selection: {
        surface: 'openai_agents_sdk',
        framework: 'openai_agents',
      },
      driver: {
        surface: 'openai_agents_sdk',
        capabilities: {
          structuredOutput: true,
        },
      },
    });

    const strandsCreation = createAgentRuntimeDriverForModel({
      providers: [{ id: 'openai', kind: 'openai', models: ['gpt-test'] }],
      credentials: [{ providerId: 'openai', connectionMethod: 'apiKey', apiKey: 'test-key' }],
      preferredSurface: 'strands_agents_sdk',
    });
    expect(strandsCreation).toMatchObject({
      ok: true,
      selection: {
        surface: 'strands_agents_sdk',
        framework: 'strands',
      },
      driver: {
        surface: 'strands_agents_sdk',
        capabilities: {
          structuredOutput: true,
        },
      },
    });
  });

  it('creates runtime drivers through injectable resolver selector and builder collaborators', () => {
    const fakeDriver: AgentRuntimeDriver = {
      surface: 'strands_agents_sdk',
      capabilities: {
        nativeHandoff: true,
        nativeMcp: true,
        nativeGuardrails: true,
        dynamicWorkflow: true,
        structuredOutput: true,
        streaming: true,
      },
      async *stream() {},
      async run(input) {
        return {
          runId: input.runId,
          surface: 'strands_agents_sdk',
          output: { kind: 'text', content: 'ok' },
          events: [],
        };
      },
    };
    const seen: string[] = [];

    const creation = createAgentRuntimeDriverForModel({
      providers: [],
      credentials: [],
      preferredReasoningEffort: 'high',
    }, {
      modelResolver: {
        resolve() {
          seen.push('resolve');
          return {
            ok: true,
            config: {
              providerId: 'openai',
              providerKind: 'openai',
              model: 'gpt-test',
              connection: { method: 'apiKey', apiKey: 'test-key' },
              reasoningEffort: 'high',
            },
          };
        },
      },
      executionSelector: {
        select(input) {
          seen.push(`select:${input.config.model}`);
          return {
            surface: 'strands_agents_sdk',
            framework: 'strands',
            modelProviderId: input.config.providerId,
            model: input.config.model,
            reasoningEffort: input.reasoningEffort,
            fallbackSurfaces: ['openai_agents_sdk', 'local_cli'],
            reason: 'test selector',
          };
        },
      },
      driverBuilder: {
        build(input) {
          seen.push(`build:${input.selection.surface}`);
          return { ok: true, driver: fakeDriver };
        },
      },
    });

    expect(seen).toEqual(['resolve', 'select:gpt-test', 'build:strands_agents_sdk']);
    expect(creation).toMatchObject({
      ok: true,
      selection: {
        surface: 'strands_agents_sdk',
        reason: 'test selector',
        reasoningEffort: 'high',
      },
      config: {
        providerId: 'openai',
        model: 'gpt-test',
      },
      driver: fakeDriver,
    });
  });

  it('delegates runtime driver construction through a surface builder registry', () => {
    const fakeDriver: AgentRuntimeDriver = {
      surface: 'local_cli',
      capabilities: {
        nativeHandoff: false,
        nativeMcp: false,
        nativeGuardrails: false,
        dynamicWorkflow: true,
        structuredOutput: true,
        streaming: true,
      },
      async *stream() {},
      async run(input) {
        return {
          runId: input.runId,
          surface: 'local_cli',
          output: { kind: 'text', content: 'ok' },
          events: [],
        };
      },
    };
    const seen: string[] = [];
    const localBuilder: RuntimeSurfaceDriverBuilder = {
      surface: 'local_cli',
      build(input) {
        seen.push(input.selection.surface);
        return { ok: true, driver: fakeDriver };
      },
    };
    const registry = new AgentRuntimeDriverBuilderRegistry([localBuilder]);
    const result = registry.build({
      request: {
        providers: [],
        credentials: [],
      },
      selection: {
        surface: 'local_cli',
        modelProviderId: 'openai',
        model: 'gpt-test',
        fallbackSurfaces: [],
        reason: 'registry test',
      },
      config: {
        providerId: 'openai',
        providerKind: 'openai',
        model: 'gpt-test',
        connection: { method: 'cli', authenticated: true },
      },
    });

    expect(seen).toEqual(['local_cli']);
    expect(result).toEqual({ ok: true, driver: fakeDriver });
  });

  it('passes composition-provided runtime session collaborators into default surface builders', async () => {
    const assemblyPlan = createContextAssemblyPlan({
      id: 'assembly-builder-session',
      requestRefId: 'req-builder-session',
      route: 'model_response',
      content: 'hello',
      workAreaIds: [],
      boundFlowIds: [],
      primaryFlowId: 'default',
      contextRefs: [],
      toolPolicy: { workspaceEdit: 'disabled' },
    });
    const manifest = createChatRuntimeManifestSnapshot({
      id: 'manifest-builder-session',
      runId: 'run-builder-session',
      providerId: 'openai',
      model: 'gpt-test',
      toolPolicy: { workspaceEdit: 'disabled' },
      contextRefs: [],
      assembly: contextAssemblyManifestProjection(assemblyPlan),
    });
    const collected: string[] = [];
    const runtimeSession = {
      ...createDefaultRuntimeDriverSessionCollaborators(),
      resultCollector: {
        async collect(input: RuntimeDriverResultCollectionInput) {
          collected.push(`${input.runId}:${input.surface}`);
          return {
            runId: input.runId,
            surface: input.surface,
            output: { kind: 'text' as const, content: 'collected through default builder' },
            events: [],
          };
        },
      },
    };
    const builder = createDefaultAgentRuntimeDriverBuilder({
      create() {
        return {
          ok: true,
          config: {
            providerId: 'openai',
            providerKind: 'openai',
            model: 'gpt-test',
            connection: { method: 'cli', authenticated: true },
          },
          client: {
            async generateStructured<T>() {
              return {} as T;
            },
            async generateText() {
              return 'unused';
            },
          },
        };
      },
    }, runtimeSession);

    const built = builder.build({
      request: {
        providers: [{ id: 'openai', kind: 'openai', models: ['gpt-test'] }],
        credentials: [{ providerId: 'openai', connectionMethod: 'cli', authenticated: true }],
      },
      selection: {
        surface: 'local_cli',
        modelProviderId: 'openai',
        model: 'gpt-test',
        fallbackSurfaces: [],
        reason: 'builder session test',
      },
      config: {
        providerId: 'openai',
        providerKind: 'openai',
        model: 'gpt-test',
        connection: { method: 'cli', authenticated: true },
      },
    });

    expect(built).toMatchObject({ ok: true });
    if (!built.ok) throw new Error(built.message);

    await expect(built.driver.run({
      runId: 'run-builder-session',
      requestRefId: 'req-builder-session',
      route: 'model_response',
      instruction: 'hello',
      history: [{ role: 'user', content: 'hello' }],
      manifest,
      assemblyPlan,
      toolPolicy: { workspaceEdit: 'disabled' },
      outputContract: { kind: 'text' },
      selection: {
        surface: 'local_cli',
        modelProviderId: 'openai',
        model: 'gpt-test',
        fallbackSurfaces: [],
        reason: 'builder session test',
      },
    })).resolves.toMatchObject({
      output: {
        kind: 'text',
        content: 'collected through default builder',
      },
    });
    expect(collected).toEqual(['run-builder-session:local_cli']);
  });

  it('lets runtime model composition provide driver session collaborators', async () => {
    const assemblyPlan = createContextAssemblyPlan({
      id: 'assembly-model-adapter-session',
      requestRefId: 'req-model-adapter-session',
      route: 'model_response',
      content: 'hello',
      workAreaIds: [],
      boundFlowIds: [],
      primaryFlowId: 'default',
      contextRefs: [],
      toolPolicy: { workspaceEdit: 'disabled' },
    });
    const manifest = createChatRuntimeManifestSnapshot({
      id: 'manifest-model-adapter-session',
      runId: 'run-model-adapter-session',
      providerId: 'openai',
      model: 'gpt-test',
      toolPolicy: { workspaceEdit: 'disabled' },
      contextRefs: [],
      assembly: contextAssemblyManifestProjection(assemblyPlan),
    });
    const collected: string[] = [];
    const adapters = runtimeModelAdapters({
      workflowAIClientFactory: {
        create() {
          return {
            ok: true,
            config: {
              providerId: 'openai',
              providerKind: 'openai',
              model: 'gpt-test',
              connection: { method: 'cli', authenticated: true },
            },
            client: {
              async generateStructured<T>() {
                return {} as T;
              },
              async generateText() {
                return 'unused';
              },
            },
          };
        },
      },
      runtimeSession: {
        ...createDefaultRuntimeDriverSessionCollaborators(),
        resultCollector: {
          async collect(input: RuntimeDriverResultCollectionInput) {
            collected.push(`${input.runId}:${input.surface}`);
            return {
              runId: input.runId,
              surface: input.surface,
              output: { kind: 'text' as const, content: 'collected through runtime model adapters' },
              events: [],
            };
          },
        },
      },
    });

    const creation = adapters.createAgentRuntimeDriver({
      providers: [{ id: 'openai', kind: 'openai', models: ['gpt-test'] }],
      credentials: [{ providerId: 'openai', connectionMethod: 'cli', authenticated: true }],
    });

    expect(creation).toMatchObject({
      ok: true,
      selection: {
        surface: 'local_cli',
      },
    });
    if (!creation.ok) throw new Error(creation.message);

    await expect(creation.driver.run({
      runId: 'run-model-adapter-session',
      requestRefId: 'req-model-adapter-session',
      route: 'model_response',
      instruction: 'hello',
      history: [{ role: 'user', content: 'hello' }],
      manifest,
      assemblyPlan,
      toolPolicy: { workspaceEdit: 'disabled' },
      outputContract: { kind: 'text' },
      selection: creation.selection,
    })).resolves.toMatchObject({
      output: {
        kind: 'text',
        content: 'collected through runtime model adapters',
      },
    });
    expect(collected).toEqual(['run-model-adapter-session:local_cli']);
  });
});
