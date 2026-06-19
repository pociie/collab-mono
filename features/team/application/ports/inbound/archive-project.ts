import type { Project } from '../../../domain/index.js';

export interface ArchiveProject {
  conduct(input: { projectId: string }): Project;
}
