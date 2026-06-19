import type { CompiledAst, DocumentPairInput } from '../../../../ast/index.js';
import type { ProjectedGraph } from '../../../domain/document-graph.js';

export type PreparedDocumentGraph = CompiledAst & {
  graph: ProjectedGraph;
};

export interface PrepareDocumentGraph {
  execute(input: DocumentPairInput): PreparedDocumentGraph;
}
