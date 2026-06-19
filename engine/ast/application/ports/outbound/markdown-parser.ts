import type { MarkdownParseResult } from '../../../domain/document/document-pair.js';

export interface MarkdownParser {
  parse(markdown: string): MarkdownParseResult;
}
