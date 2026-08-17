import type { OperationDocumentGraph } from '../domain/document-graph.js';
import { BoundedDocumentSourceSet } from '../domain/document-source.js';
import type {
  OperationDocumentGraphPort,
  OperationDocumentGraphRequest,
} from './operation-document-graph-port.js';

export class InspectOperationDocumentGraph {
  constructor(private readonly graphPort: OperationDocumentGraphPort) {}

  async execute(request: OperationDocumentGraphRequest): Promise<OperationDocumentGraph> {
    const bounded = new BoundedDocumentSourceSet(request.sources);
    const changedDocumentIds = bounded.assertChangedDocumentIds(
      request.changedDocumentIds ?? [],
    );
    return await this.graphPort.inspect({ sources: bounded.sources, changedDocumentIds });
  }
}
