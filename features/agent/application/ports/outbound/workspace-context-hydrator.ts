export interface WorkspaceFileRef {
  readonly kind: 'workspace_file';
  readonly path: string;
  readonly name: string;
  readonly content?: string;
}

export interface WorkspaceDirectoryRef {
  readonly kind: 'workspace_directory';
  readonly path: string;
  readonly name: string;
  readonly role?: 'target' | 'context';
}

export type WorkspaceRef = WorkspaceFileRef | WorkspaceDirectoryRef;

export interface HydratedWorkspaceFileRef {
  readonly kind: 'workspace_file';
  readonly path: string;
  readonly name: string;
  readonly content: string;
  readonly truncated: boolean;
}

export interface DiscoveredContextFile {
  readonly name: string;
  readonly path: string;
  readonly content: string;
  readonly truncated: boolean;
}

export interface HydratedWorkspaceDirectoryRef {
  readonly kind: 'workspace_directory';
  readonly path: string;
  readonly name: string;
  readonly role?: 'target' | 'context';
  readonly tree: string;
  readonly fileCount: number;
  // 디렉터리 주변에서 발견한 context 파일(AGENTS/CLAUDE/.collab 등). prompt enrich용.
  readonly contextFiles?: readonly DiscoveredContextFile[];
}

export type HydratedWorkspaceRef = HydratedWorkspaceFileRef | HydratedWorkspaceDirectoryRef;

export interface WorkspaceContextHydratorOptions {
  readonly maxFileChars?: number;
  readonly maxDirectoryDepth?: number;
}

export interface WorkspaceContextHydrator {
  hydrate(
    refs: readonly WorkspaceRef[],
    workspaceRoot: string,
    options?: WorkspaceContextHydratorOptions,
  ): Promise<readonly HydratedWorkspaceRef[]>;
}
