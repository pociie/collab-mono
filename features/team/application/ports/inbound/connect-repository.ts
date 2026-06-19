import type { Project, RepositoryPurpose, RepositoryKind, SyncMode } from '../../../domain/index.js';

export interface ConnectRepository {
  conduct(input: {
    projectId: string;
    id: string;
    purpose: RepositoryPurpose;
    kind: RepositoryKind;
    label: string;
    target: string;
    path?: string;
    syncMode: SyncMode;
  }): Project;
}
