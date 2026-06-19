import type { Doc } from '../../../domain/document/active-document.js';
import type { Edge } from '../../../domain/hierarchy/vertex-hierarchy.js';

export interface SerializeDocumentSidecar {
  execute(doc: Doc, edges?: Edge[]): string;
}
