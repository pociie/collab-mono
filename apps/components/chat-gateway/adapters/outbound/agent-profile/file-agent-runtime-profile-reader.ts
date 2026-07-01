import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import type { AgentRuntimeUserProfile } from '../../../application/ports/outbound/runtime/runtime-read-model.js';
import type { AgentRuntimeProfileReader } from '../../../application/ports/outbound/runtime/agent-runtime-profile-reader.js';

const COLLAB_ROOT = process.env['COLLAB_ROOT'] ?? process.cwd();

export function createFileAgentRuntimeProfileReader(): AgentRuntimeProfileReader {
  return {
    async read(userId: string): Promise<AgentRuntimeUserProfile | undefined> {
      const paths = [
        resolve(COLLAB_ROOT, '.collab.artifact', 'agents', 'personal', 'active-profile.json'),
        resolve(COLLAB_ROOT, '.collab.artifact', 'agents', 'users', userId, 'profile.json'),
      ];
      for (const path of paths) {
        try {
          const raw = await readFile(path, 'utf-8');
          const parsed = JSON.parse(raw) as AgentRuntimeUserProfile;
          if (parsed?.kind === 'collab-agent-runtime-profile') return parsed;
        } catch {
          // Try the next runtime profile location.
        }
      }
      return undefined;
    },
  };
}
