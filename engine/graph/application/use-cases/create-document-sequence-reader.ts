import { findPath } from '../../domain/sequence/find-sequence-path.js';
import {
  getNextIds,
  getPreviousIds,
  traceBackward,
  traceForward,
} from '../../domain/sequence/sequence-query.js';
import type { ProjectedGraph } from '../../domain/document-graph.js';
import type { DocumentSequenceReader } from '../ports/inbound/read-document-sequence.js';

export const createDocumentSequenceReaderUseCase = (
  graph: ProjectedGraph,
): DocumentSequenceReader => ({
  getPreviousIds: (id) => getPreviousIds(graph, id),
  getNextIds: (id) => getNextIds(graph, id),
  traceBackward: (id) => traceBackward(graph, id),
  traceForward: (id) => traceForward(graph, id),
  findPath: (from, to) => findPath(graph, from, to),
});
