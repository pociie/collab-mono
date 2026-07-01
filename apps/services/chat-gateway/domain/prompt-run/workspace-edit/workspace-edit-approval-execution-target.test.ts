import { describe, expect, it } from 'vitest';
import {
  WorkspaceEditApprovalExecutionTarget,
} from './workspace-edit-approval-execution-target.js';

describe('WorkspaceEditApprovalExecutionTarget', () => {
  it('describes missing approval execution targets', () => {
    const target = WorkspaceEditApprovalExecutionTarget.from({
      orchestratorRun: { id: 'orch-1' },
    });

    expect(target.step()).toEqual({
      kind: 'missing',
      orchestratorRun: { id: 'orch-1' },
      subAgentRun: undefined,
    });
    expect(target.partialTarget()).toEqual({
      orchestratorRun: { id: 'orch-1' },
      subAgentRun: undefined,
    });
    expect(target.readyTarget()).toBeUndefined();
  });

  it('describes ready approval execution targets', () => {
    const orchestratorRun = { id: 'orch-1' };
    const subAgentRun = { id: 'sub-1' };
    const target = WorkspaceEditApprovalExecutionTarget.from({
      orchestratorRun,
      subAgentRun,
    });

    expect(target.step()).toEqual({
      kind: 'ready',
      orchestratorRun,
      subAgentRun,
    });
    expect(target.partialTarget()).toEqual({
      orchestratorRun,
      subAgentRun,
    });
    expect(target.readyTarget()).toEqual({
      orchestratorRun,
      subAgentRun,
    });
  });
});
