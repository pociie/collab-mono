import { remarkMarkdownParser } from '../adapters/outbound/markdown/remark-markdown-parser.js';
import { yamlSidecarCodec } from '../adapters/outbound/sidecar/yaml-sidecar-codec.js';
import type { MarkdownParser } from '../application/ports/outbound/markdown-parser.js';
import type { SidecarCodec } from '../application/ports/outbound/sidecar-codec.js';
import { createCompileDocumentPairUseCase } from '../application/use-cases/compile-document-pair/compile-document-pair-use-case.js';

export type CreateDocumentAstCompilerInput = {
  markdownParser?: MarkdownParser;
  sidecarCodec?: SidecarCodec;
};

export const createDocumentAstCompiler = ({
  markdownParser = remarkMarkdownParser,
  sidecarCodec = yamlSidecarCodec,
}: CreateDocumentAstCompilerInput = {}) => (
  createCompileDocumentPairUseCase({ markdownParser, sidecarCodec })
);
