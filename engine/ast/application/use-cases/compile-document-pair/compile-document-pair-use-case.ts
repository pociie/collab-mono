import type { CompileDocumentPair } from '../../ports/inbound/compile-document-pair.js';
import type { MarkdownParser } from '../../ports/outbound/markdown-parser.js';
import type { SidecarCodec } from '../../ports/outbound/sidecar-codec.js';
import type {
  CompiledAst,
  DocumentPairInput,
  ParsedDocumentPair,
} from '../../../domain/document/document-pair.js';
import { validateDocumentIntegrity } from '../../../domain/document/document-integrity.js';
import { normalizeSidecarDocument } from './normalize-sidecar-document.js';

export type CreateCompileDocumentPairUseCaseInput = {
  markdownParser: MarkdownParser;
  sidecarCodec: SidecarCodec;
};

export const createCompileDocumentPairUseCase = ({
  markdownParser,
  sidecarCodec,
}: CreateCompileDocumentPairUseCaseInput): CompileDocumentPair => {
  const parse = (input: DocumentPairInput): ParsedDocumentPair => {
    const markdown = markdownParser.parse(input.markdown.body);
    const sidecar = sidecarCodec.decode(input.sidecar.body);
    return {
      sidecarSnapshot: sidecar.snapshot,
      anchors: markdown.anchors,
      blocks: markdown.blocks,
      diagnostics: [...markdown.diagnostics, ...sidecar.diagnostics],
    };
  };

  return {
    parse,
    execute: (input: DocumentPairInput): CompiledAst => {
      const parsed = parse(input);
      const normalized = normalizeSidecarDocument(parsed.sidecarSnapshot);
      return {
        doc: normalized.doc,
        edges: normalized.declaredEdges,
        anchors: parsed.anchors,
        blocks: parsed.blocks,
        diagnostics: [
          ...parsed.diagnostics,
          ...validateDocumentIntegrity({ doc: normalized.doc, anchors: parsed.anchors }),
        ],
      };
    },
  };
};
