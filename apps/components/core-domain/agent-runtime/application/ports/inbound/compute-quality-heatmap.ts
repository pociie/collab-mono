import type { QualityHeatmap } from '../../../domain/quality/index.js';

export interface ComputeQualityHeatmap {
  conduct(input?: { declarationIds?: string[] }): Promise<QualityHeatmap>;
}
