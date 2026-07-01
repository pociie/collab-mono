import type { Project } from '../../../domain/project/project.js';

export interface EnrollProject {
  conduct(input: {
    id: string;
    teamId: string;
    name: string;
    description?: string;
    color?: string;
  }): Project;
}
