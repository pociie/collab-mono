import { projectGraph } from '../../domain/project-document-graph.js';
import { validateHierarchy } from '../../domain/hierarchy/validate-hierarchy.js';
import { validateGraph } from '../../domain/sequence/validate-sequence.js';
import type { PrepareDocumentGraph } from '../ports/inbound/prepare-document-graph.js';
import type { DocumentAstCompiler } from '../ports/outbound/document-ast-compiler.js';

export const createPrepareDocumentGraphUseCase = (deps: {
  compiler: DocumentAstCompiler;
}): PrepareDocumentGraph => ({
  execute: (input) => {
    const ast = deps.compiler.compile(input);
    const graph = projectGraph(ast.doc, ast.edges);
    return {
      ...ast,
      graph,
      diagnostics: [
        ...ast.diagnostics,
        ...validateHierarchy(ast.doc, graph.hierarchy),
        ...validateGraph(graph),
      ],
    };
  },
});
