import type { Project } from '../../../domain/project/project.js';
import type { KnowledgeSourceOrigin } from '../../../domain/project/knowledge-source.js';

export interface AttachKnowledgeSource {
  conduct(input: {
    projectId: string;
    id: string;
    name: string;
    origin: KnowledgeSourceOrigin;
    ref: string;
  }): Project;
}
