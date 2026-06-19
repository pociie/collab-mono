import type {
  CompiledAst,
  DocumentPairInput,
  ParsedDocumentPair,
} from '../../../domain/document/document-pair.js';

export interface CompileDocumentPair {
  parse(input: DocumentPairInput): ParsedDocumentPair;
  execute(input: DocumentPairInput): CompiledAst;
}
