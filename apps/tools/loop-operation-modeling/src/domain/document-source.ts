import { DocumentIdentifier } from './document-graph.js';

export interface OperationDocumentSource {
  readonly uri: string;
  readonly content: string;
}

export class BoundedDocumentSourceSet {
  static readonly maximumDocuments = 64;

  readonly sources: readonly OperationDocumentSource[];

  constructor(sources: readonly OperationDocumentSource[]) {
    if (sources.length === 0 || sources.length > BoundedDocumentSourceSet.maximumDocuments) {
      throw new Error(
        `document source count must be from 1 to ${BoundedDocumentSourceSet.maximumDocuments}`,
      );
    }

    const uris = new Set<string>();
    for (const source of sources) {
      if (!source.uri || uris.has(source.uri)) {
        throw new Error(`document source URI must be non-empty and unique: ${source.uri}`);
      }
      if (!source.content.trim()) {
        throw new Error(`document source content must be non-empty: ${source.uri}`);
      }
      uris.add(source.uri);
    }

    this.sources = Object.freeze(sources.map(source => Object.freeze({ ...source })));
    Object.freeze(this);
  }

  assertChangedDocumentIds(ids: readonly string[]): readonly string[] {
    const normalized = ids.map(id => new DocumentIdentifier(id).value);
    if (new Set(normalized).size !== normalized.length) {
      throw new Error('changed document identifiers must be unique');
    }
    // A document identifier is a domain name, not a source URI. Membership is
    // checked by the graph provider after parsing the bounded source set.
    return Object.freeze(normalized);
  }
}
