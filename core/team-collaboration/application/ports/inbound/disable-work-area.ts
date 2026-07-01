import type { Project } from '../../../domain/project/project.js';

export interface DisableWorkArea {
  conduct(input: { projectId: string; areaId: string }): Project;
}
