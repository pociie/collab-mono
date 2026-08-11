import { resolve } from 'node:path';

export function runtimeAgentConfigurationRoot(collabRoot: string): string {
  return resolve(collabRoot, '.collab', 'memory', 'configuration');
}

export function runtimeUserProfilePath(collabRoot: string, userId: string): string {
  return resolve(
    runtimeAgentConfigurationRoot(collabRoot),
    'agents',
    'users',
    encodeURIComponent(userId),
    'profile.json',
  );
}

export function runtimeTeamArtifactRoot(collabRoot: string): string {
  return runtimeAgentConfigurationRoot(collabRoot);
}

export function sourceWorkAreaArtifactRoot(collabRoot: string): string {
  return resolve(collabRoot, 'artifacts', 'agents', 'work-area', 'runtime');
}
