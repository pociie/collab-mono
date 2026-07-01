import { describe, expect, it } from 'vitest';
import {
  WorkspaceEditPlanningPreparationReadiness,
} from './workspace-edit-planning-preparation-readiness.js';

describe('WorkspaceEditPlanningPreparationReadiness', () => {
  it('exposes review readiness without leaking planning ok flags to callers', () => {
    const preparation = {
      ok: true as const,
      subAgentRun: { id: 'sub-1' },
      plan: { summary: 'README 수정' },
      prepared: { manifest: {} },
    };

    const readiness = WorkspaceEditPlanningPreparationReadiness.from(preparation);

    expect(readiness.reviewPreparation()).toBe(preparation);
    expect(readiness.step()).toEqual({
      kind: 'review_ready',
      preparation,
    });
  });

  it('exposes interrupted planning as a gateway preparation step', () => {
    const preparation = {
      ok: false as const,
      reason: 'pre_execution_interruption' as const,
      subAgentRun: { id: 'sub-1' },
    };

    const readiness = WorkspaceEditPlanningPreparationReadiness.from(preparation);

    expect(readiness.reviewPreparation()).toBeUndefined();
    expect(readiness.step()).toEqual({
      kind: 'interrupted',
      preparation,
    });
  });
});
