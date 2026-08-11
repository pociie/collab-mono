import { readFile } from 'node:fs/promises';
import type { AgentRuntimeUserProfile } from '../../../application/ports/outbound/runtime/runtime-read-model.js';
import type { AgentRuntimeProfileReader } from '../../../application/ports/outbound/runtime/agent-runtime-profile-reader.js';
import { runtimeUserProfilePath } from './runtime-agent-configuration-paths.js';

export function createFileAgentRuntimeProfileReader(
  config: {
    readonly collabRoot?: string;
  } = {},
): AgentRuntimeProfileReader {
  const collabRoot = config.collabRoot ?? process.env['COLLAB_ROOT'] ?? process.cwd();
  return {
    async read(userId: string): Promise<AgentRuntimeUserProfile | undefined> {
      try {
        const raw = await readFile(runtimeUserProfilePath(collabRoot, userId), 'utf-8');
        const parsed = JSON.parse(raw) as AgentRuntimeUserProfile;
        if (parsed?.kind === 'collab-agent-runtime-profile' && parsed.userId === userId) {
          return parsed;
        }
      } catch {
        // Missing or invalid runtime configuration is an unresolved selection.
      }
      return undefined;
    },
  };
}
