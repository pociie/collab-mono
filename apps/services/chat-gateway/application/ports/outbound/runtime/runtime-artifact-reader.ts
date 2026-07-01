import type {
  RuntimeArtifactBundle,
} from '../../../../domain/prompt-run/index.js';

export const RUNTIME_ARTIFACT_READER = Symbol('RUNTIME_ARTIFACT_READER');

export interface RuntimeArtifactReader {
  read(input: {
    workspacePath?: string;
    userId: string;
    teamId: string;
    tierPreference?: 'personal' | 'team';
  }): Promise<RuntimeArtifactBundle | undefined>;
}
