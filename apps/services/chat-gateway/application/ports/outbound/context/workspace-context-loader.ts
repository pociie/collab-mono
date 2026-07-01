import type {
  PromptRunHydratedWorkspaceContextRef,
  PromptRunWorkspaceContextRef,
} from '../../../../domain/prompt-run/index.js';

export const WORKSPACE_CONTEXT_LOADER = Symbol('WORKSPACE_CONTEXT_LOADER');

export interface WorkspaceContextLoader {
  hydrateWorkspaceRefs(input: {
    readonly refs: readonly PromptRunWorkspaceContextRef[];
    readonly workspacePath: string;
  }): Promise<readonly PromptRunHydratedWorkspaceContextRef[]>;
}
