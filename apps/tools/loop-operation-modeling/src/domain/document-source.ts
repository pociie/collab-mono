import { DocumentIdentifier } from './document-graph.js';

export interface OperationDocumentSource {
  readonly uri: string;
  readonly content: string;
}

export class BoundedDocumentSourceSet {
  static readonly maximumDocuments = 64;
  static readonly maximumBytesPerDocument = 256 * 1024;
  static readonly maximumAggregateBytes = 4 * 1024 * 1024;

  readonly sources: readonly OperationDocumentSource[];

  constructor(sources: readonly OperationDocumentSource[]) {
    BoundedDocumentSourceSet.assertDocumentCount(sources.length);

    const encoder = new TextEncoder();
    BoundedDocumentSourceSet.assertByteLengths(
      sources.map(source => encoder.encode(source.content).byteLength),
    );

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
    BoundedDocumentSourceSet.assertChangedDocumentCount(ids.length, this.sources.length);
    const normalized = ids.map(id => new DocumentIdentifier(id).value);
    if (new Set(normalized).size !== normalized.length) {
      throw new Error('changed document identifiers must be unique');
    }
    // A document identifier is a domain name, not a source URI. Membership is
    // checked by the graph provider after parsing the bounded source set.
    return Object.freeze(normalized);
  }

  static assertDocumentCount(count: number): void {
    if (
      !Number.isSafeInteger(count) ||
      count < 1 ||
      count > BoundedDocumentSourceSet.maximumDocuments
    ) {
      throw new Error(
        `document source count must be from 1 to ${BoundedDocumentSourceSet.maximumDocuments}`,
      );
    }
  }

  static assertChangedDocumentCount(changedCount: number, admittedDocumentCount: number): void {
    if (
      !Number.isSafeInteger(changedCount) ||
      changedCount < 0 ||
      changedCount > admittedDocumentCount
    ) {
      throw new Error('changed document count cannot exceed admitted document count');
    }
  }

  static assertByteLengths(byteLengths: readonly number[]): void {
    if (
      byteLengths.some(
        byteLength =>
          !Number.isSafeInteger(byteLength) ||
          byteLength < 0 ||
          byteLength > BoundedDocumentSourceSet.maximumBytesPerDocument,
      )
    ) {
      throw new Error(
        `document source UTF-8 bytes must not exceed ${BoundedDocumentSourceSet.maximumBytesPerDocument}`,
      );
    }
    const aggregate = byteLengths.reduce((sum, byteLength) => sum + byteLength, 0);
    if (aggregate > BoundedDocumentSourceSet.maximumAggregateBytes) {
      throw new Error(
        `aggregate document source UTF-8 bytes must not exceed ${BoundedDocumentSourceSet.maximumAggregateBytes}`,
      );
    }
  }
}
