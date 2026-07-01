import { documentAstCompiler } from '../adapters/outbound/ast/document-ast-compiler.js';
import type { DocumentAstCompiler } from '../application/ports/outbound/document-ast-compiler.js';
import { createPrepareDocumentGraphUseCase } from '../application/use-cases/prepare-document-graph-use-case.js';

export const createDocumentGraphPreparer = ({
  compiler = documentAstCompiler,
}: {
  compiler?: DocumentAstCompiler;
} = {}) => createPrepareDocumentGraphUseCase({ compiler });
