import { dirname, isAbsolute, resolve } from 'node:path';
import type { ChatContextRefDto } from '../types.js';

export function inferWorkspacePathFromContextRefs(
  refs: readonly ChatContextRefDto[] | undefined,
): string | undefined {
  if (!refs?.length) return undefined;
  const targetDir = refs.find(
    (ref): ref is Extract<ChatContextRefDto, { kind: 'workspace_directory' }> =>
      ref.kind === 'workspace_directory' && ref.role === 'target' && isAbsolute(ref.path),
  );
  if (!targetDir) return undefined;
  const parent = dirname(resolve(targetDir.path));
  return parent && parent !== '.' ? parent : undefined;
}

export function resolveChatWorkspacePath(input: {
  explicitWorkspacePath: string | undefined;
  contextRefs: readonly ChatContextRefDto[] | undefined;
}): string | undefined {
  const explicit = input.explicitWorkspacePath?.trim();
  return explicit && isAbsolute(explicit)
    ? explicit
    : inferWorkspacePathFromContextRefs(input.contextRefs);
}
