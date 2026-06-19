import type { TrackingDiagnostic } from '../../../domain/diagnostics/tracking-diagnostic.js';
import type { ProvenancePath } from '../../../domain/provenance/provenance-path.js';

export type TracePublicationQuery = {
  reportId: string;
  publicationId: string;
};

export type TracePublicationResult = {
  paths: ProvenancePath[];
  diagnostics: TrackingDiagnostic[];
};

export interface TracePublication {
  execute(query: TracePublicationQuery): Promise<TracePublicationResult>;
}
