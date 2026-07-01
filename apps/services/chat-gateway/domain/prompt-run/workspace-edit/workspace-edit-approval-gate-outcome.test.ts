import { describe, expect, it } from 'vitest';
import {
  WorkspaceEditApprovalGateOutcome,
} from './workspace-edit-approval-gate-outcome.js';

describe('WorkspaceEditApprovalGateOutcome', () => {
  it('closes the approval gate before approval when the gate stops execution', () => {
    const outcome = WorkspaceEditApprovalGateOutcome.from({
      shouldStop: true,
      summary: '위험이 해결되지 않았습니다.',
    });

    expect(outcome.kind()).toBe('closed_before_approval');
    expect(outcome.step()).toEqual({
      kind: 'closed_before_approval',
      reason: 'stopped',
      gate: {
        shouldStop: true,
        summary: '위험이 해결되지 않았습니다.',
      },
    });
  });

  it('closes the approval gate before approval when more context is required', () => {
    const outcome = WorkspaceEditApprovalGateOutcome.from({
      shouldRequestContext: true,
      summary: '추가 컨텍스트가 필요합니다.',
    });

    expect(outcome.kind()).toBe('closed_before_approval');
    expect(outcome.step()).toEqual({
      kind: 'closed_before_approval',
      reason: 'context_required',
      gate: {
        shouldRequestContext: true,
        summary: '추가 컨텍스트가 필요합니다.',
      },
    });
  });

  it('waits for approval when the gate can proceed', () => {
    const outcome = WorkspaceEditApprovalGateOutcome.from({
      summary: '승인 후 진행할 수 있습니다.',
    });

    expect(outcome.kind()).toBe('waiting_for_approval');
    expect(outcome.step()).toEqual({
      kind: 'waiting_for_approval',
      gate: {
        summary: '승인 후 진행할 수 있습니다.',
      },
    });
  });
});
