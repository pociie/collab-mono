export type WorkspaceEditApprovalPathStep =
  | {
      readonly kind: 'unavailable';
      readonly reason: 'missing_workspace_root';
    }
  | {
      readonly kind: 'access_boundary';
      readonly workspaceEditRoot: string;
    }
  | {
      readonly kind: 'approval_review';
      readonly workspaceEditRoot: string;
    };

export interface WorkspaceEditApprovalPathInput {
  readonly workspacePath?: string;
  readonly workspaceEditPolicy?: string;
}

export class WorkspaceEditApprovalPath {
  private constructor(private readonly input: WorkspaceEditApprovalPathInput) {}

  static from(input: WorkspaceEditApprovalPathInput): WorkspaceEditApprovalPath {
    return new WorkspaceEditApprovalPath(input);
  }

  workspaceEditRoot(): string | undefined {
    const step = this.step();
    return step.kind === 'unavailable' ? undefined : step.workspaceEditRoot;
  }

  requiresAccessBoundary(): boolean {
    return this.step().kind === 'access_boundary';
  }

  step(): WorkspaceEditApprovalPathStep {
    const workspaceEditRoot = this.input.workspacePath?.trim();
    if (!workspaceEditRoot) {
      return {
        kind: 'unavailable',
        reason: 'missing_workspace_root',
      };
    }
    if (this.input.workspaceEditPolicy === 'disabled') {
      return {
        kind: 'access_boundary',
        workspaceEditRoot,
      };
    }
    return {
      kind: 'approval_review',
      workspaceEditRoot,
    };
  }
}
