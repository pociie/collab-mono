import type { CompiledAst, DocumentPairInput } from '../../../../ast/index.js';

export interface DocumentAstCompiler {
  compile(input: DocumentPairInput): CompiledAst;
}
