import type { PromptRunRequestRef } from '../../../../domain/prompt-run/index.js';
import { describe, expect, it } from 'vitest';
import type { OrchestratorRun, SubAgentRun } from '../../../../domain/prompt-run/index.js';
import { RuntimeTextExecutionContext } from './runtime-text-execution-context.js';

const requestRef: PromptRunRequestRef = {
  id: 'req-1',
  label: 'Request',
  excerpt: 'Answer me',
};

const orchestratorRun: OrchestratorRun = {
  id: 'orch-1',
  requestRefId: 'req-1',
  userInstruction: 'Answer me',
  status: 'running',
  contextRefs: [],
  subAgentRunIds: ['sub-1'],
  createdAt: 1,
};

const subAgentRun: SubAgentRun = {
  id: 'sub-1',
  orchestratorRunId: 'orch-1',
  label: 'Model response',
  purpose: 'answer user',
  instruction: 'Answer me',
  status: 'running',
  contextRefs: [],
  createdAt: 1,
};

async function* emptyEvents() {}

describe('RuntimeTextExecutionContext', () => {
  it('projects runtime driver, stream, and completion inputs', () => {
    const cancellationController = new AbortController();
    const ownerToolPolicy = Object.freeze({
      executionProfile: 'strict' as const,
      workspaceEdit: 'disabled' as const,
      providerNativeTools: 'disabled' as const,
    });
    const ownerSandbox = Object.freeze({
      kind: 'runtime-filesystem-sandbox' as const,
      mode: 'read_only' as const,
    });
    const context = RuntimeTextExecutionContext.from({
      client: { id: 'socket-1', emit() {} } as never,
      agentRuntimeDriverFactory: {} as never,
      runs: {} as never,
      clientPublisher: {} as never,
      requestRef,
      taskRef: { id: 'task-1', label: 'Task', status: 'running' },
      orchestratorRun,
      subAgentRun,
      teamSettings: {
        modelProviders: [{ id: 'openai', kind: 'openai', models: ['gpt-5'] }],
        modelAuth: [{ providerId: 'openai', authenticated: true }],
        entries: [],
        declarations: [],
      },
      prepared: {
        manifest: { mcps: [{ name: 'filesystem' }] },
        assemblyPlan: { id: 'assembly-1' },
        handoffPackage: { id: 'handoff-1' },
        handoffReloadPlan: { shouldReload: false },
        dynamicWorkflow: { id: 'workflow-1' },
        capabilityCards: [
          {
            id: 'reviewer',
            skillRefs: [{ name: 'review-skill', packageRef: 'pkg-review' }],
          },
        ],
        runtimeAccess: {
          effectiveToolPolicy: ownerToolPolicy,
          sandbox: ownerSandbox,
        },
      } as never,
      route: 'model_response',
      instruction: 'Answer me',
      system: 'system',
      history: [{ role: 'user', content: 'Answer me' }],
      providerId: 'openai',
      model: 'gpt-5',
      reasoningEffort: 'high',
      executionSurface: 'local_cli',
      toolPolicy: {
        executionProfile: 'guided',
        webSearch: 'disabled',
        browserFetch: 'disabled',
        fileRead: 'workspaceOnly',
        shellCommand: 'disabled',
        workspaceEdit: 'proposalOnly',
        providerNativeTools: 'disabled',
      },
      runtimeSandbox: {} as never,
      agentRuntimeProfile: { profileId: 'profile-1' } as never,
      continuationState: { mode: 'fresh' } as never,
      outputSummary: '모델 응답 생성을 완료했습니다.',
      completedTraceSummary: '모델 응답을 생성했습니다.',
      runtimeRouteSession: {} as never,
      cancellationSignal: cancellationController.signal,
    });

    expect(context.driverRequest()).toMatchObject({
      preferredProviderId: 'openai',
      preferredModel: 'gpt-5',
      preferredReasoningEffort: 'high',
      preferredSurface: 'local_cli',
      requiresNativeHandoff: true,
      requiresNativeMcp: true,
    });
    expect(context.driverRequest()).not.toHaveProperty('cancellationSignal');
    const driverExecutionInput = context.driverExecutionInput({
      surface: 'local_cli',
      modelProviderId: 'openai',
      model: 'gpt-5',
      fallbackSurfaces: [],
      reason: 'configured',
    });
    expect(driverExecutionInput).toMatchObject({
      runId: 'sub-1',
      requestRefId: 'req-1',
      route: 'model_response',
      instruction: 'Answer me',
      outputContract: {
        kind: 'text',
        summary: '모델 응답 생성을 완료했습니다.',
      },
      dynamicWorkflowCapabilityCards: [
        {
          id: 'reviewer',
          skillRefs: [{ name: 'review-skill', packageRef: 'pkg-review' }],
        },
      ],
      selection: {
        surface: 'local_cli',
      },
      cancellationSignal: cancellationController.signal,
      toolPolicy: {
        executionProfile: 'strict',
        workspaceEdit: 'disabled',
        providerNativeTools: 'disabled',
      },
      runtimeSandbox: {
        kind: 'runtime-filesystem-sandbox',
        mode: 'read_only',
      },
    });
    expect(driverExecutionInput.toolPolicy).toBe(ownerToolPolicy);
    expect(driverExecutionInput.runtimeSandbox).toBe(ownerSandbox);
    expect(context.streamConsumptionInput(emptyEvents())).toMatchObject({
      orchestratorRun,
      subAgentRun,
      requestRef,
      taskRef: { id: 'task-1', label: 'Task', status: 'running' },
      cancellationSignal: cancellationController.signal,
    });
    expect(context.completionInput(subAgentRun, 'done')).toEqual({
      subAgentRun,
      reply: 'done',
      outputSummary: '모델 응답 생성을 완료했습니다.',
      traceSummary: '모델 응답을 생성했습니다.',
    });
  });

  it('reconciles only the gateway-approved read-only Codex credential mount', () => {
    const preparedSandbox = {
      kind: 'runtime-filesystem-sandbox' as const,
      mode: 'read_only' as const,
      workspaceRoot: '/workspace/project',
      readRoots: ['/workspace/project'],
      writeRoots: ['/workspace/project/.collab/runtime'],
      mounts: [
        {
          id: 'workspace',
          kind: 'workspace' as const,
          root: '/workspace/project',
          access: 'read_only' as const,
          description: 'Prepared workspace.',
        },
      ],
      blockedPatterns: ['**/.env'],
      allowSymlink: false,
      maxReadBytes: 123,
      maxWriteBytes: 456,
      execution: {
        surface: 'local_cli' as const,
        cwd: '/workspace/project',
        allowedExecutables: ['codex'],
        inheritEnvironment: false,
        providerNativeTools: 'disabled' as const,
      },
    };
    const gatewaySandbox = {
      ...preparedSandbox,
      mode: 'workspace_write' as const,
      workspaceRoot: '/gateway/workspace',
      readRoots: ['/gateway/workspace', '/runtime/codex-home'],
      writeRoots: ['/gateway/workspace'],
      mounts: [
        {
          id: 'workspace',
          kind: 'workspace' as const,
          root: '/gateway/workspace',
          access: 'agent_write' as const,
          description: 'Must not be reconciled.',
        },
        {
          id: 'codex-home',
          kind: 'approved_root' as const,
          root: '/runtime/codex-home',
          access: 'read_only' as const,
          description: 'Codex CLI home mounted read-only.',
        },
      ],
      execution: {
        ...preparedSandbox.execution,
        cwd: '/gateway/workspace',
        inheritEnvironment: true,
      },
    };
    const context = RuntimeTextExecutionContext.from({
      requestRef,
      orchestratorRun,
      subAgentRun,
      route: 'model_response',
      instruction: 'Answer me',
      history: [],
      prepared: {
        manifest: {},
        assemblyPlan: {},
        runtimeAccess: {
          effectiveToolPolicy: { workspaceEdit: 'disabled' },
          sandbox: preparedSandbox,
        },
      },
      runtimeSandbox: gatewaySandbox,
      outputSummary: 'done',
      teamSettings: {
        modelProviders: [
          { id: 'codex', kind: 'openai', models: ['gpt-test'] },
          { id: 'enterprise-codex', kind: 'openai', models: ['gpt-test'] },
          { id: 'claude-local', kind: 'anthropic', models: ['claude-test'] },
        ],
        modelAuth: [],
        entries: [],
        declarations: [],
      },
    } as never);

    const executionInput = context.driverExecutionInput({
      surface: 'local_cli',
      modelProviderId: 'codex',
      model: 'gpt-test',
      fallbackSurfaces: [],
      reason: 'configured',
    });

    expect(executionInput.runtimeSandbox).toMatchObject({
      mode: 'read_only',
      workspaceRoot: '/workspace/project',
      writeRoots: ['/workspace/project/.collab/runtime'],
      blockedPatterns: ['**/.env'],
      allowSymlink: false,
      maxReadBytes: 123,
      maxWriteBytes: 456,
      execution: {
        cwd: '/workspace/project',
        inheritEnvironment: false,
      },
    });
    expect(executionInput.runtimeSandbox?.readRoots).toEqual([
      '/workspace/project',
      '/runtime/codex-home',
    ]);
    expect(executionInput.runtimeSandbox?.mounts).toEqual([
      preparedSandbox.mounts[0],
      gatewaySandbox.mounts[1],
    ]);

    const arbitraryOpenAIProviderInput = context.driverExecutionInput({
      surface: 'local_cli',
      modelProviderId: 'enterprise-codex',
      model: 'gpt-test',
      fallbackSurfaces: [],
      reason: 'configured',
    });
    expect(arbitraryOpenAIProviderInput.runtimeSandbox?.readRoots).toEqual([
      '/workspace/project',
      '/runtime/codex-home',
    ]);

    const anthropicInput = context.driverExecutionInput({
      surface: 'local_cli',
      modelProviderId: 'claude-local',
      model: 'claude-test',
      fallbackSurfaces: [],
      reason: 'configured',
    });
    expect(anthropicInput.runtimeSandbox).toBe(preparedSandbox);

    const unconfiguredOpenAIAliasInput = context.driverExecutionInput({
      surface: 'local_cli',
      modelProviderId: 'openai',
      model: 'gpt-test',
      fallbackSurfaces: [],
      reason: 'configured',
    });
    expect(unconfiguredOpenAIAliasInput.runtimeSandbox).toBe(preparedSandbox);
  });
});
