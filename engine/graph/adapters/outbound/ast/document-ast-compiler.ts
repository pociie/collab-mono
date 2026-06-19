import { compileDocumentPair } from '../../../../ast/document-pair.js';
import type { DocumentAstCompiler } from '../../../application/ports/outbound/document-ast-compiler.js';

export const documentAstCompiler: DocumentAstCompiler = {
  compile: compileDocumentPair,
};
