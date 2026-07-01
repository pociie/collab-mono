import type {
  PromptRunContextRef,
} from '../../../../domain/prompt-run/index.js';

export const WORKSPACE_ROOT_RESOLVER = Symbol('WORKSPACE_ROOT_RESOLVER');

export interface WorkspaceRootResolutionRequest {
  readonly explicitWorkspacePath?: string;
  readonly contextRefs?: readonly PromptRunContextRef[];
}

export interface WorkspaceRootResolver {
  resolve(request: WorkspaceRootResolutionRequest): string | undefined;
}
