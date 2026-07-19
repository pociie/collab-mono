import type { TrackingDiagnostic } from '../../../domain/diagnostics/tracking-diagnostic.js';
import type { ProvenancePath } from '../../../domain/provenance/provenance-path.js';

export type TraceEvidenceQuery = {
  reportId: string;
  evidenceId: string;
};

export type TraceEvidenceResult = {
  paths: ProvenancePath[];
  diagnostics: TrackingDiagnostic[];
};

export interface TraceEvidence {
  execute(query: TraceEvidenceQuery): Promise<TraceEvidenceResult>;
}
