import type { Project } from '../../../domain/project/project.js';

export interface ActivateAgent {
  conduct(input: { projectId: string; agentId: string }): Project;
}
