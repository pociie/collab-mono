import { describe, expect, it, vi } from 'vitest';
import type {
  OrchestratorRun,
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import {
  WorkspaceEditPlanningRunOpening,
} from './workspace-edit-planning-run-opening.js';

const orchestratorRun: OrchestratorRun = {
  id: 'orch-1',
  requestRefId: 'req-1',
  userInstruction: 'Edit files',
  status: 'running',
  contextRefs: [],
  subAgentRunIds: [],
  createdAt: 1,
};

const openedRun: SubAgentRun = {
  id: 'sub-1',
  orchestratorRunId: 'orch-1',
  label: 'Writer',
  purpose: 'Writer가 요청을 파일 생성/수정 계획으로 변환합니다.',
  instruction: 'prompt',
  status: 'running',
  contextRefs: [],
  createdAt: 2,
};

describe('WorkspaceEditPlanningRunOpening', () => {
  it('opens a workspace edit planning run with agent-specific planning language', () => {
    const client = { emit: vi.fn() };
    const runs = {
      createSubAgentRun: vi.fn(() => openedRun),
    };

    const result = WorkspaceEditPlanningRunOpening.from({
      client,
      runs,
      promptRunLookup: (() => undefined) as never,
    }).open({
      orchestratorRun,
      content: 'README를 업데이트해줘',
      workspacePath: '/workspace',
      history: [],
      contextRefs: [{
        kind: 'workspace_file',
        path: 'README.md',
        name: 'README.md',
        content: '# Old',
      }],
      attachments: [{
        path: 'notes.md',
        name: 'notes.md',
        content: 'Use concise docs',
      }],
      runtimeClaim: {
        agent: {
          agent: {
            id: 'writer',
            name: 'Writer',
            tier: 'personal',
            scope: ['workspace'],
            instructions: 'Edit files safely',
          },
          policy: {
            allowModelOverride: true,
            allowInstructionAppend: true,
            requiresApproval: false,
            preferredModel: 'gpt-test',
          },
        },
        workAreaIds: ['area-1'],
        flowIds: ['flow-1'],
        primaryFlowId: 'flow-1',
        reason: 'workspace edit',
      },
      providerId: 'openai',
      model: 'gpt-test',
      flowId: 'flow-1',
    });

    expect(result).toBe(openedRun);
    expect(runs.createSubAgentRun).toHaveBeenCalledWith(client, orchestratorRun, expect.objectContaining({
      label: 'Writer',
      purpose: 'Writer가 요청을 파일 생성/수정 계획으로 변환합니다.',
      providerId: 'openai',
      model: 'gpt-test',
      flowId: 'flow-1',
      contextRefs: [expect.objectContaining({ kind: 'workspace_file', path: 'README.md' })],
      instruction: expect.stringContaining('README를 업데이트해줘'),
    }));
    expect(runs.createSubAgentRun).toHaveBeenCalledWith(client, orchestratorRun, expect.objectContaining({
      instruction: expect.stringContaining('/workspace'),
    }));
  });

  it('uses default planning language when no agent is claimed', () => {
    const client = { emit: vi.fn() };
    const runs = {
      createSubAgentRun: vi.fn(() => openedRun),
    };

    WorkspaceEditPlanningRunOpening.from({
      client,
      runs,
      promptRunLookup: (() => undefined) as never,
    }).open({
      orchestratorRun,
      content: '파일을 수정해줘',
      workspacePath: '/workspace',
      contextRefs: [],
      runtimeClaim: {
        workAreaIds: [],
        flowIds: ['flow-1'],
        primaryFlowId: 'flow-1',
        reason: 'workspace edit',
      },
      flowId: 'flow-1',
    });

    expect(runs.createSubAgentRun).toHaveBeenCalledWith(client, orchestratorRun, expect.objectContaining({
      label: '워크스페이스 파일 작성',
      purpose: '사용자 요청을 파일 생성/수정 계획으로 변환하고 런타임이 적용할 산출물을 준비합니다.',
    }));
  });
});
