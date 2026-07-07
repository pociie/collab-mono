export interface WorkAreaDto {
  workAreaId: string;
  label: string;
  color?: string;
  description?: string;
  order?: number;
}

export interface WorkAreaCatalogDto {
  teamId: string;
  workAreas: WorkAreaDto[];
}

export type WorkAreaRole =
  | 'plan'
  | 'design'
  | 'front'
  | 'back'
  | 'data'
  | 'devops'
  | 'review'
  | 'doc';
