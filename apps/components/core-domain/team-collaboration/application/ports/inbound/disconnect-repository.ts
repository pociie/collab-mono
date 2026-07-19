import type { Project } from '../../../domain/project/project.js';

export interface DisconnectRepository {
  conduct(input: { projectId: string; connectionId: string }): Project;
}
