import type { Project } from '../../../domain/project/project.js';

export interface DetachKnowledgeSource {
  conduct(input: { projectId: string; sourceId: string }): Project;
}
