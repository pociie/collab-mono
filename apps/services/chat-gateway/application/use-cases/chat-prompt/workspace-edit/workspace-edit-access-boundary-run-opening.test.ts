import { describe, expect, it, vi } from 'vitest';
import type {
  OrchestratorRun,
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import {
  WorkspaceEditAccessBoundaryRunOpening,
} from './workspace-edit-access-boundary-run-opening.js';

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
  label: '워크스페이스 파일 작성 권한 확인',
  purpose: '선택한 모델 권한에 따라 파일 수정 요청을 처리할 수 있는지 확인합니다.',
  instruction: 'Edit files',
  status: 'running',
  contextRefs: [],
  createdAt: 2,
};

describe('WorkspaceEditAccessBoundaryRunOpening', () => {
  it('opens a workspace edit permission boundary run', () => {
    const client = { emit: vi.fn() };
    const runs = {
      createSubAgentRun: vi.fn(() => openedRun),
    };

    const result = WorkspaceEditAccessBoundaryRunOpening.from({
      client,
      runs,
    }).open({
      orchestratorRun,
      instruction: 'Edit files',
      contextRefs: [{
        kind: 'workspace_file',
        path: 'README.md',
        name: 'README.md',
      }],
      providerId: 'openai',
      model: 'gpt-test',
      flowId: 'flow-1',
    });

    expect(result).toBe(openedRun);
    expect(runs.createSubAgentRun).toHaveBeenCalledWith(client, orchestratorRun, {
      label: '워크스페이스 파일 작성 권한 확인',
      purpose: '선택한 모델 권한에 따라 파일 수정 요청을 처리할 수 있는지 확인합니다.',
      instruction: 'Edit files',
      contextRefs: [expect.objectContaining({ kind: 'workspace_file', path: 'README.md' })],
      providerId: 'openai',
      model: 'gpt-test',
      flowId: 'flow-1',
    });
  });
});
