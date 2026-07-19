import type { Project } from '../../../domain/project/project.js';

export interface EnableWorkArea {
  conduct(input: { projectId: string; areaId: string }): Project;
}
