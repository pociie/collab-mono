import type { Project } from '../../../domain/index.js';

export interface DisableWorkArea {
  conduct(input: { projectId: string; areaId: string }): Project;
}
