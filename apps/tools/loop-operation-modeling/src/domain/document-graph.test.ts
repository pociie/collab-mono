import { describe, expect, it } from 'vitest';

import { DocumentIdentifier, OperationDocumentGraph, SymbolIdentifier } from './document-graph.js';
import { BoundedDocumentSourceSet } from './document-source.js';

describe('operation document graph domain', () => {
  it('rejects invalid identifiers and duplicate document snapshots', () => {
    expect(() => new DocumentIdentifier('bad id')).toThrow(/invalid document identifier/u);
    expect(() => new SymbolIdentifier('bad/id', 'policy')).toThrow(/invalid symbol identifier/u);
    expect(
      () =>
        new OperationDocumentGraph({
          documents: [
            { id: 'doc', sourceUri: 'memory:/one.loopop', imports: [], symbols: [] },
            { id: 'doc', sourceUri: 'memory:/two.loopop', imports: [], symbols: [] },
          ],
          references: [],
          diagnostics: [],
          affectedDocumentIds: [],
        }),
    ).toThrow(/duplicate document snapshot/u);
  });

  it('returns mutation-isolated snapshots', () => {
    const graph = new OperationDocumentGraph({
      documents: [
        {
          id: 'doc',
          sourceUri: 'memory:/doc.loopop',
          imports: ['policyDoc'],
          symbols: [{ id: 'work', kind: 'work_order', documentId: 'doc' }],
        },
      ],
      references: [],
      diagnostics: [],
      affectedDocumentIds: [],
    });

    const first = graph.snapshot();
    (first.documents[0].imports as string[]).push('mutated');
    expect(graph.snapshot().documents[0].imports).toEqual(['policyDoc']);
  });

  it('bounds explicit document inputs and changed identifiers', () => {
    const sources = new BoundedDocumentSourceSet([
      { uri: 'memory:/doc.loopop', content: 'document doc {}' },
    ]);
    expect(sources.assertChangedDocumentIds(['doc'])).toEqual(['doc']);
    expect(() => new BoundedDocumentSourceSet([])).toThrow(/document source count/u);
  });
});
