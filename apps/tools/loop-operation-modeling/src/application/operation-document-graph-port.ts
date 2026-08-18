import type { OperationDocumentGraph } from '../domain/document-graph.js';
import type { OperationDocumentSource } from '../domain/document-source.js';

export interface OperationDocumentGraphRequest {
  readonly sources: readonly OperationDocumentSource[];
  readonly changedDocumentIds?: readonly string[];
}

export interface OperationDocumentGraphPort {
  inspect(request: OperationDocumentGraphRequest): Promise<OperationDocumentGraph>;
}
