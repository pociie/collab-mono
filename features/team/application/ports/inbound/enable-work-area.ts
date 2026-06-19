import type { Project } from '../../../domain/index.js';

export interface EnableWorkArea {
  conduct(input: { projectId: string; areaId: string }): Project;
}
