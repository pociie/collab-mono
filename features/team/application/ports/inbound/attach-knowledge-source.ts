import type { Project, KnowledgeSourceOrigin } from '../../../domain/index.js';

export interface AttachKnowledgeSource {
  conduct(input: {
    projectId: string;
    id: string;
    name: string;
    origin: KnowledgeSourceOrigin;
    ref: string;
  }): Project;
}
