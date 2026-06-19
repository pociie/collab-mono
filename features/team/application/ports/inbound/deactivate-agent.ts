import type { Project } from '../../../domain/index.js';

export interface DeactivateAgent {
  conduct(input: { projectId: string; agentId: string }): Project;
}
