import type { Diagnostic } from '../diagnostic.js';
import type { Edge } from '../hierarchy/vertex-hierarchy.js';
import type { Doc } from './active-document.js';

export type MarkdownAnchor = {
  id: string;
  headingPath: string[];
  excerpt: string;
  range?: { startLine: number; endLine: number };
  contentHash?: string;
};

export type MarkdownAnchorIndex = Record<string, MarkdownAnchor>;

export type MarkdownBlockType =
  | 'heading'
  | 'paragraph'
  | 'list'
  | 'code'
  | 'blockquote'
  | 'thematic_break'
  | 'table'
  | 'html';

export type MarkdownBlock = {
  id: string;
  type: MarkdownBlockType;
  text: string;
  anchorId?: string;
  depth?: number;
  ordered?: boolean;
  items?: string[];
  language?: string;
  /** Exact source slice for lossless downstream projections. */
  raw?: string;
};

export type MarkdownParseResult = {
  anchors: MarkdownAnchorIndex;
  blocks: MarkdownBlock[];
  diagnostics: Diagnostic[];
};

export type MarkdownInput = {
  path: string;
  body: string;
};

export type SidecarInput = {
  path: string;
  body: string;
};

export type DocumentPairInput = {
  markdown: MarkdownInput;
  sidecar: SidecarInput;
};

export type ParsedDocumentPair = {
  sidecarSnapshot: unknown;
  anchors: MarkdownAnchorIndex;
  blocks: MarkdownBlock[];
  diagnostics: Diagnostic[];
};

export type CompiledAst = {
  doc: Doc;
  edges: Edge[];
  anchors: MarkdownAnchorIndex;
  blocks: MarkdownBlock[];
  diagnostics: Diagnostic[];
};
