import type { RuntimeFilesystemSandboxPolicy } from '../../../../application/runtime-filesystem-sandbox.js';

export function codexHomeEnvironment(
  sandbox: RuntimeFilesystemSandboxPolicy,
): Readonly<{ CODEX_HOME: string }> | undefined {
  const codexHomeMounts = sandbox.mounts.filter(mount => mount.id === 'codex-home');
  if (codexHomeMounts.length !== 1) return undefined;
  const [codexHome] = codexHomeMounts;
  return codexHome ? Object.freeze({ CODEX_HOME: codexHome.root }) : undefined;
}
