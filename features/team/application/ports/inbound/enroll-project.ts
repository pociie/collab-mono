import type { Project } from '../../../domain/index.js';

export interface EnrollProject {
  conduct(input: {
    id: string;
    teamId: string;
    name: string;
    description?: string;
    color?: string;
  }): Project;
}
