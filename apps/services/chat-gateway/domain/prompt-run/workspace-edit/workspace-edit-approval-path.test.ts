import { describe, expect, it } from 'vitest';
import {
  WorkspaceEditApprovalPath,
} from './workspace-edit-approval-path.js';

describe('WorkspaceEditApprovalPath', () => {
  it('marks approval readiness unavailable without a workspace root', () => {
    const path = WorkspaceEditApprovalPath.from({
      workspacePath: undefined,
      workspaceEditPolicy: 'proposalOnly',
    });

    expect(path.workspaceEditRoot()).toBeUndefined();
    expect(path.requiresAccessBoundary()).toBe(false);
    expect(path.step()).toEqual({
      kind: 'unavailable',
      reason: 'missing_workspace_root',
    });
  });

  it('routes disabled workspace edits to the access boundary response', () => {
    const path = WorkspaceEditApprovalPath.from({
      workspacePath: ' /workspace ',
      workspaceEditPolicy: 'disabled',
    });

    expect(path.workspaceEditRoot()).toBe('/workspace');
    expect(path.requiresAccessBoundary()).toBe(true);
    expect(path.step()).toEqual({
      kind: 'access_boundary',
      workspaceEditRoot: '/workspace',
    });
  });

  it('routes editable workspace requests to approval review', () => {
    const path = WorkspaceEditApprovalPath.from({
      workspacePath: '/workspace',
      workspaceEditPolicy: 'proposalOnly',
    });

    expect(path.workspaceEditRoot()).toBe('/workspace');
    expect(path.requiresAccessBoundary()).toBe(false);
    expect(path.step()).toEqual({
      kind: 'approval_review',
      workspaceEditRoot: '/workspace',
    });
  });
});
