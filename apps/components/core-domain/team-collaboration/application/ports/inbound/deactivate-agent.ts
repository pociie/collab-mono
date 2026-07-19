import type { Project } from '../../../domain/project/project.js';

export interface DeactivateAgent {
  conduct(input: { projectId: string; agentId: string }): Project;
}
