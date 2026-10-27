import type { Heading, RootContent } from 'mdast';
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import { diagnostic, type Diagnostic } from '../../../domain/diagnostic.js';
import type {
  MarkdownAnchorIndex,
  MarkdownBlock,
  MarkdownParseResult,
} from '../../../domain/document/document-pair.js';
import type { MarkdownParser } from '../../../application/ports/outbound/markdown-parser.js';

const ANCHOR_PATTERN = /<!--\s*collab:anchor\s+id=["']([^"']+)["']\s*-->/;
const TABLE_DELIMITER_CELL = /^:?-{1,}:?$/;

const textOf = (node: unknown): string => {
  if (!node || typeof node !== 'object') return '';

  const value = 'value' in node && typeof node.value === 'string' ? node.value : '';
  const children = 'children' in node && Array.isArray(node.children) ? node.children : [];
  return value || children.map(textOf).join('');
};

const hash = (value: string): string => {
  let result = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    result ^= value.charCodeAt(index);
    result = Math.imul(result, 16777619);
  }
  return (result >>> 0).toString(16).padStart(8, '0');
};

const isMeaningful = (node: RootContent): boolean => {
  if (node.type === 'html') return false;
  return textOf(node).trim().length > 0 || node.type === 'code';
};

const updateHeadingPath = (path: string[], heading: Heading): string[] => {
  const next = path.slice(0, heading.depth - 1);
  next[heading.depth - 1] = textOf(heading).trim();
  return next.filter(Boolean);
};

const sourceOf = (markdown: string, node: RootContent): string | undefined => {
  const start = node.position?.start.offset;
  const end = node.position?.end.offset;
  if (start === undefined || end === undefined) return undefined;
  return markdown.slice(start, end);
};

const splitTableRow = (line: string): string[] => {
  const trimmed = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  const cells: string[] = [];
  let current = '';
  let escaped = false;
  for (const character of trimmed) {
    if (escaped) {
      current += character;
      escaped = false;
    } else if (character === '\\') {
      current += character;
      escaped = true;
    } else if (character === '|') {
      cells.push(current.trim());
      current = '';
    } else {
      current += character;
    }
  }
  cells.push(current.trim());
  return cells;
};

const isPipeTable = (raw: string): boolean => {
  const lines = raw.split(/\r?\n/).filter(line => line.trim().length > 0);
  if (lines.length < 2 || !lines[0]?.includes('|') || !lines[1]?.includes('|')) return false;
  const header = splitTableRow(lines[0]);
  const delimiter = splitTableRow(lines[1]);
  return (
    header.length > 0 &&
    header.length === delimiter.length &&
    delimiter.every(cell => TABLE_DELIMITER_CELL.test(cell.replace(/\s/g, '')))
  );
};

const toBlock = (
  markdown: string,
  node: RootContent,
  index: number,
  anchorId?: string,
): MarkdownBlock | undefined => {
  const raw = sourceOf(markdown, node);
  if (node.type === 'html') {
    if (ANCHOR_PATTERN.test(node.value)) return undefined;
    return { id: `block-${index + 1}`, type: 'html', text: node.value, raw, anchorId };
  }
  if (node.type === 'thematicBreak') {
    return { id: `block-${index + 1}`, type: 'thematic_break', text: '', raw, anchorId };
  }
  if (node.type === 'heading') {
    return {
      id: `block-${index + 1}`,
      type: 'heading',
      text: textOf(node).trim(),
      depth: node.depth,
      raw,
      anchorId,
    };
  }
  if (node.type === 'code') {
    return {
      id: `block-${index + 1}`,
      type: 'code',
      text: node.value,
      language: node.lang ?? undefined,
      raw,
      anchorId,
    };
  }
  if (node.type === 'list') {
    return {
      id: `block-${index + 1}`,
      type: 'list',
      text: textOf(node).trim(),
      ordered: node.ordered ?? false,
      items: node.children.map(item => textOf(item).trim()),
      raw,
      anchorId,
    };
  }
  if (node.type === 'blockquote') {
    return {
      id: `block-${index + 1}`,
      type: 'blockquote',
      text: textOf(node).trim(),
      raw,
      anchorId,
    };
  }
  if (node.type === 'paragraph') {
    return {
      id: `block-${index + 1}`,
      type: raw && isPipeTable(raw) ? 'table' : 'paragraph',
      text: textOf(node).trim(),
      raw,
      anchorId,
    };
  }
  return undefined;
};

export const parseMarkdown = (markdown: string): MarkdownParseResult => {
  const root = unified().use(remarkParse).parse(markdown);
  const anchors: MarkdownAnchorIndex = {};
  const anchorByBlockIndex = new Map<number, string>();
  const diagnostics: Diagnostic[] = [];
  let headingPath: string[] = [];

  root.children.forEach((node, index) => {
    if (node.type === 'heading') {
      headingPath = updateHeadingPath(headingPath, node);
      return;
    }

    if (node.type !== 'html') return;

    const match = ANCHOR_PATTERN.exec(node.value);
    if (!match) return;

    const [, id] = match;
    const targetIndex = root.children.findIndex(
      (candidate, candidateIndex) => candidateIndex > index && isMeaningful(candidate),
    );
    const target = root.children[targetIndex];
    if (!target) {
      diagnostics.push(
        diagnostic(
          'warning',
          'anchor.target_missing',
          `Anchor "${id}" 뒤에 연결할 markdown block이 없습니다.`,
          `anchors.${id}`,
        ),
      );
      return;
    }

    if (anchors[id]) {
      diagnostics.push(
        diagnostic(
          'error',
          'anchor.duplicate',
          `Anchor "${id}"가 중복 선언되었습니다.`,
          `anchors.${id}`,
        ),
      );
      return;
    }

    const excerpt = textOf(target).trim();
    anchors[id] = {
      id,
      headingPath,
      excerpt,
      range: target.position
        ? { startLine: target.position.start.line, endLine: target.position.end.line }
        : undefined,
      contentHash: hash(`${headingPath.join(' > ')}\n${excerpt}`),
    };
    anchorByBlockIndex.set(targetIndex, id);
  });

  const blocks = root.children
    .map((node, index) => toBlock(markdown, node, index, anchorByBlockIndex.get(index)))
    .filter((block): block is MarkdownBlock => Boolean(block));

  return { anchors, blocks, diagnostics };
};

export const remarkMarkdownParser: MarkdownParser = {
  parse: parseMarkdown,
};
