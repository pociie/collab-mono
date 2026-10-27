// Projection consumed by document UI adapters.
export type DocumentDiagnostic = {
  level: 'info' | 'warning' | 'error';
  code: string;
  message: string;
  path?: string;
};

export type DocumentBlock = {
  id: string;
  type:
    | 'heading'
    | 'paragraph'
    | 'list'
    | 'code'
    | 'blockquote'
    | 'thematic_break'
    | 'table'
    | 'html';
  text: string;
  anchorId?: string;
  depth?: number;
  ordered?: boolean;
  items?: string[];
  language?: string;
  raw?: string;
};

export type DocumentAnchor = {
  id: string;
  headingPath: string[];
  excerpt: string;
  range?: { startLine: number; endLine: number };
  contentHash?: string;
};

export type Document = {
  id: string;
  title?: string;
  icon?: string;
  workAreaId: string;
  dueDate: string;
  syncedAt?: string;
  markdown: string;
  blocks: DocumentBlock[];
  anchors: Record<string, DocumentAnchor>;
  diagnostics: DocumentDiagnostic[];
};
