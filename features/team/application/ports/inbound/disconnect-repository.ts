import type { Project } from '../../../domain/index.js';

export interface DisconnectRepository {
  conduct(input: { projectId: string; connectionId: string }): Project;
}
