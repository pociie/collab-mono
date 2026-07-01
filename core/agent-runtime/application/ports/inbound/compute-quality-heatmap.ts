import type { QualityHeatmap } from '../../../domain/index.js';

export interface ComputeQualityHeatmap {
  conduct(input?: { declarationIds?: string[] }): Promise<QualityHeatmap>;
}
