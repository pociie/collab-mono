import type { PromptRunRequestRef } from '../../../../domain/prompt-run/index.js';
import { describe, expect, it } from 'vitest';
import type { OrchestratorRun, SubAgentRun } from '../../../../domain/prompt-run/index.js';
import { ModelReplyExecutionContext } from './model-reply-execution-context.js';

const requestRef: PromptRunRequestRef = {
  id: 'req-1',
  label: 'Request',
  excerpt: 'hello',
};

const orchestratorRun: OrchestratorRun = {
  id: 'orch-1',
  requestRefId: 'req-1',
  userInstruction: 'hello',
  status: 'running',
  contextRefs: [],
  subAgentRunIds: [],
  createdAt: 1,
};

const subAgentRun: SubAgentRun = {
  id: 'sub-1',
  orchestratorRunId: 'orch-1',
  label: '모델 응답 생성',
  purpose: 'answer',
  instruction: 'hello',
  status: 'running',
  contextRefs: [],
  createdAt: 1,
};

const planDocumentInstruction = [
  '문서 제목: 날씨 정보 조사 계획',
  '계획 스킬 프로필: plan-document-generation/v1',
].join('\n');

describe('ModelReplyExecutionContext', () => {
  it('projects model reply inputs for each response collaborator', () => {
    const prepared = { manifest: {}, assemblyPlan: {} } as never;
    const context = ModelReplyExecutionContext.from({
      requestRef,
      taskRef: { id: 'task-1', label: 'Task', status: 'running' },
      orchestratorRun,
      primaryFlowId: 'flow-1',
      content: planDocumentInstruction,
      history: [{ role: 'user', content: 'previous' }],
      contextRefs: [{ kind: 'workspace_file', path: 'docs/plan', name: 'Plan' }],
      workspacePath: '/workspace',
      providerId: 'openai',
      model: 'gpt-5',
      reasoningEffort: 'high',
      executionSurface: 'local_cli',
      outputContractRef: 'contract:markdown-document-draft',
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
      runtimeClaim: {
        workAreaIds: ['general'],
        flowIds: ['flow-1'],
        primaryFlowId: 'flow-1',
        reason: 'test',
      },
      teamSettings: {
        modelProviders: [],
        modelAuth: [],
        entries: [],
        declarations: [],
      },
      handoffFlow: { id: 'handoff-1' } as never,
      continuationState: { mode: 'fresh' } as never,
      handoffReloadPlan: { shouldReload: false } as never,
      runtimeKnowledgeEvidence: [{ id: 'evidence-1' }] as never,
      effectiveAttachments: [{ path: 'docs/readme.md', name: 'readme' }],
      promptRunLookup: (() => undefined) as never,
      routeControl: { routeKind: 'model_response' } as never,
    });

    expect(context.runOpeningInput()).toMatchObject({
      orchestratorRun,
      content: planDocumentInstruction,
      providerId: 'openai',
      model: 'gpt-5',
      flowId: 'flow-1',
    });
    expect(context.routeControlNegotiationInput(subAgentRun)).toMatchObject({
      requestRef,
      orchestratorRun,
      primaryRun: subAgentRun,
    });
    expect(context.runtimePreparationInput(subAgentRun)).toMatchObject({
      subAgentRun,
      requestRefId: 'req-1',
      primaryFlowId: 'flow-1',
      userRequest: planDocumentInstruction,
      workspacePath: '/workspace',
    });
    expect(
      context.preExecutionInterruptionInput(subAgentRun, { reason: 'approval' } as never),
    ).toMatchObject({
      requestRef,
      orchestratorRun,
      subAgentRun,
      interruption: { reason: 'approval' },
      instructionContext: {
        kind: 'plan_document_generation',
        profile: 'plan-document-generation/v1',
        sourceRefs: expect.arrayContaining([
          'artifacts/agent-loop/document/plan-execution-readiness/skill/loop-plan-generation/SKILL.md',
          'artifacts/agent-loop/document/plan-execution-readiness/skill/plan-execution-readiness-review/SKILL.md',
        ]),
        outputContractRefs: [
          'contract:markdown-document-draft',
          'contract:collab-mission-anchor/v1',
        ],
        retainedAcrossResume: true,
      },
    });
    expect(context.answerGenerationInput(subAgentRun, prepared)).toMatchObject({
      requestRef,
      orchestratorRun,
      subAgentRun,
      prepared,
      content: planDocumentInstruction,
      flowId: 'flow-1',
      workspacePath: '/workspace',
      outputContractRef: 'contract:markdown-document-draft',
    });

    const resumed = context.withContextResponse({
      contextRequestId: 'context-1',
      response: { disposition: 'provided', content: '최근 30일을 조사 범위로 합니다.' },
    });
    expect(resumed.answerGenerationInput(subAgentRun, prepared)).toMatchObject({
      content: planDocumentInstruction,
      contextRefs: expect.arrayContaining([
        expect.objectContaining({
          id: 'context-1',
          label: 'HITL 보완 요구사항',
          content: '최근 30일을 조사 범위로 합니다.',
        }),
      ]),
    });
  });
});
