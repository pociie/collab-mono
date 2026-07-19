import type { Project } from '../../../domain/project/project.js';
import type { RepositoryPurpose, RepositoryKind, SyncMode } from '../../../domain/project/repository-connection.js';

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
