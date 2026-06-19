import type { Project } from '../../../domain/index.js';

export interface DetachKnowledgeSource {
  conduct(input: { projectId: string; sourceId: string }): Project;
}
