import type { Project } from '../../../domain/project/project.js';

export interface ArchiveProject {
  conduct(input: { projectId: string }): Project;
}
