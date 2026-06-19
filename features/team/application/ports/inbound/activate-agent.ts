import type { Project } from '../../../domain/index.js';

export interface ActivateAgent {
  conduct(input: { projectId: string; agentId: string }): Project;
}
