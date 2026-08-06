export const WORKSPACE_WRITE_ACCESS_RESOLVER = Symbol('WORKSPACE_WRITE_ACCESS_RESOLVER');

export interface WorkspaceWriteAccessResolutionInput {
  readonly requestRefId: string;
  readonly principal: {
    readonly teamId: string;
    readonly userId: string;
  };
  readonly candidateRoot?: string;
  readonly observedAt: number;
}

export interface WorkspaceWriteAccessEvidence {
  readonly hasWriteAccess: boolean;
  readonly workspacePath?: string;
  readonly source: 'authorized_workspace_edit_boundary' | 'verified_read_only' | 'unavailable';
  readonly evidenceRefs: readonly string[];
}

export interface WorkspaceWriteAccessResolver {
  resolve(input: WorkspaceWriteAccessResolutionInput): Promise<WorkspaceWriteAccessEvidence>;
}
