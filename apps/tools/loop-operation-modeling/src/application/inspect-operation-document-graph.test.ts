import { describe, expect, it } from 'vitest';

import { OperationDocumentGraph } from '../domain/document-graph.js';
import { InspectOperationDocumentGraph } from './inspect-operation-document-graph.js';
import type {
  OperationDocumentGraphPort,
  OperationDocumentGraphRequest,
} from './operation-document-graph-port.js';

class InMemoryGraphPort implements OperationDocumentGraphPort {
  lastRequest?: OperationDocumentGraphRequest;

  async inspect(request: OperationDocumentGraphRequest): Promise<OperationDocumentGraph> {
    this.lastRequest = request;
    return new OperationDocumentGraph({
      projectionCompleteness: 'complete',
      documents: [],
      references: [],
      diagnostics: [],
      affectedDocumentIds: [],
    });
  }
}

describe('InspectOperationDocumentGraph', () => {
  it('bounds and forwards explicit sources without knowing Langium', async () => {
    const port = new InMemoryGraphPort();
    const useCase = new InspectOperationDocumentGraph(port);
    await useCase.execute({
      sources: [{ uri: 'memory:/plan.loopop', content: 'document planDoc {}' }],
      changedDocumentIds: ['planDoc'],
    });
    expect(port.lastRequest?.sources).toHaveLength(1);
    expect(port.lastRequest?.changedDocumentIds).toEqual(['planDoc']);
  });

  it('rejects empty inputs before invoking the provider', async () => {
    const port = new InMemoryGraphPort();
    await expect(new InspectOperationDocumentGraph(port).execute({ sources: [] })).rejects.toThrow(
      /document source count/u,
    );
    expect(port.lastRequest).toBeUndefined();
  });
});
