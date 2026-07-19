import { Injectable } from '@nestjs/common';
import { dirname, isAbsolute, resolve } from 'node:path';
import type {
  WorkspaceRootResolutionRequest,
  WorkspaceRootResolver,
} from '../../../application/ports/outbound/workspace/workspace-root-resolver.js';
import type {
  PromptRunContextRef,
} from '../../../domain/prompt-run/index.js';

function inferWorkspaceRootFromContextRefs(
  refs: readonly PromptRunContextRef[] | undefined,
): string | undefined {
  if (!refs?.length) return undefined;
  const targetDir = refs.find(
    (ref): ref is Extract<PromptRunContextRef, { kind: 'workspace_directory' }> =>
      ref.kind === 'workspace_directory' && ref.role === 'target' && isAbsolute(ref.path),
  );
  if (!targetDir) return undefined;
  const parent = dirname(resolve(targetDir.path));
  return parent && parent !== '.' ? parent : undefined;
}

@Injectable()
export class LocalWorkspaceRootResolverService implements WorkspaceRootResolver {
  resolve(request: WorkspaceRootResolutionRequest): string | undefined {
    const explicit = request.explicitWorkspacePath?.trim();
    return explicit && isAbsolute(explicit)
      ? explicit
      : inferWorkspaceRootFromContextRefs(request.contextRefs);
  }
}
