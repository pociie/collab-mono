import type { WorkAreaCatalogDto } from '../../../read-model.js';

export interface ReadTeamWorkAreasInput {
  readonly teamId: string;
}

export interface ReadTeamWorkAreas {
  conduct(input: ReadTeamWorkAreasInput): Promise<WorkAreaCatalogDto>;
}
