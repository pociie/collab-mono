export type WorkspaceEditFileAction = 'create' | 'update';

export interface WorkspaceEditFileChange {
  readonly path: string;
  readonly action: WorkspaceEditFileAction;
  readonly content: string;
}

export interface WorkspaceEditPlan {
  readonly summary: string;
  readonly files: readonly WorkspaceEditFileChange[];
  readonly verification?: readonly string[];
}
