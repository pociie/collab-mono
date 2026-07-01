import type {
  PromptRunRoutingKnowledgeSearchDocument,
  PromptRunRoutingKnowledgeSearchMode,
} from '../../../domain/prompt-run/index.js';

export type LocalManifestRoutingKnowledgeDocument = {
  readonly id: string;
  readonly kind: string;
  readonly sourcePath: string;
  readonly scenarioId?: string;
  readonly title: string;
  readonly headings?: string[];
  readonly tags?: string[];
  readonly policyHints?: string[];
  readonly excerpt?: string;
  readonly searchText?: string;
};

export class LocalManifestRoutingKnowledgeSearch {
  private constructor(private readonly input: {
    readonly documents: readonly LocalManifestRoutingKnowledgeDocument[];
    readonly content: string;
    readonly workspacePath?: string;
    readonly contextRefKinds: readonly string[];
    readonly mode: PromptRunRoutingKnowledgeSearchMode;
  }) {}

  static from(input: {
    readonly documents: readonly LocalManifestRoutingKnowledgeDocument[];
    readonly content: string;
    readonly workspacePath?: string;
    readonly contextRefKinds: readonly string[];
    readonly mode: PromptRunRoutingKnowledgeSearchMode;
  }): LocalManifestRoutingKnowledgeSearch {
    return new LocalManifestRoutingKnowledgeSearch(input);
  }

  query(): string {
    return normalizeSearchText([
      this.input.content,
      this.input.workspacePath,
      ...this.input.contextRefKinds,
    ].filter(Boolean).join(' '));
  }

  documents(limit: number): PromptRunRoutingKnowledgeSearchDocument[] {
    const queryTokens = tokenize(this.query());
    return this.input.documents
      .map(document => ({
        document,
        score: scoreDocument(document, queryTokens, this.input.mode),
      }))
      .filter(entry => entry.score > 0)
      .sort((left, right) => right.score - left.score)
      .slice(0, limit)
      .map(entry => documentProjection(entry.document, entry.score));
  }
}

function documentProjection(
  document: LocalManifestRoutingKnowledgeDocument,
  score: number,
): PromptRunRoutingKnowledgeSearchDocument {
  return {
    id: document.id,
    kind: document.kind,
    sourcePath: document.sourcePath,
    scenarioId: document.scenarioId,
    title: document.title,
    tags: document.tags ?? [],
    policyHints: document.policyHints ?? [],
    score: Number(score.toFixed(3)),
    excerpt: document.excerpt ?? '',
  };
}

function scoreDocument(
  document: LocalManifestRoutingKnowledgeDocument,
  queryTokens: readonly string[],
  mode: PromptRunRoutingKnowledgeSearchMode,
): number {
  const textTokens = tokenize([
    document.title,
    document.sourcePath,
    ...(document.headings ?? []),
    ...(document.tags ?? []),
    ...(document.policyHints ?? []),
    document.searchText,
  ].filter(Boolean).join(' '));
  const textSet = new Set(textTokens);
  const overlap = queryTokens.filter(token => textSet.has(token));
  return overlap.length +
    phraseScore(document, queryTokens) +
    tagScore(document.tags ?? [], queryTokens) +
    kindScore(document.kind, mode) +
    (document.policyHints ?? []).length * 0.08;
}

function phraseScore(
  document: LocalManifestRoutingKnowledgeDocument,
  queryTokens: readonly string[],
): number {
  const text = [
    document.title,
    document.sourcePath,
    document.searchText,
    ...(document.tags ?? []),
  ].join(' ').toLowerCase();
  let score = 0;
  const phrases: readonly [string, readonly string[]][] = [
    ['permission_gate', ['permission', 'gate', '권한', '승인', '수락', '거절']],
    ['coordination', ['subagent', 'coordination', '조정', '의견']],
    ['workspace_write', ['docs', '문서', '작성', 'workspace', 'edit', 'write']],
    ['design_gallery', ['디자인', '시안', 'image', 'gallery', 'frontend', 'ui']],
    ['rag', ['rag', 'lightrag', 'knowledge', 'retrieval', '검색']],
  ];
  for (const [needle, relatedTokens] of phrases) {
    if (text.includes(needle) && relatedTokens.some(token => queryTokens.includes(token))) score += 1.4;
  }
  return score;
}

function tagScore(tags: readonly string[], queryTokens: readonly string[]): number {
  let score = 0;
  const tagTerms: Record<string, readonly string[]> = {
    approval: ['승인', '수락', '거절', '권한', 'approval', 'reject'],
    'permission-gate': ['권한', '승인', 'permission', 'gate'],
    coordination: ['subagent', '조정', 'coordination', 'orchestrator'],
    'workspace-write': ['docs', '문서', '작성', '수정', 'workspace', 'edit'],
    'design-artifact': ['디자인', '시안', 'image', 'frontend', 'ui'],
    routing: ['라우팅', 'routing', 'route'],
    rag: ['rag', 'lightrag', 'knowledge', '검색'],
  };
  for (const tag of tags) {
    if ((tagTerms[tag] ?? []).some(term => queryTokens.includes(term))) score += 0.7;
  }
  return score;
}

function kindScore(kind: string, mode: PromptRunRoutingKnowledgeSearchMode): number {
  if (mode === 'local' && (kind === 'routing_scenario' || kind === 'domain_source')) return 0.4;
  if (mode === 'global' && kind === 'plan_document') return 0.6;
  if (mode === 'hybrid' && (kind === 'plan_document' || kind === 'routing_scenario')) return 0.5;
  if (mode === 'mix') return 0.3;
  return 0;
}

function tokenize(text: string): string[] {
  return normalizeSearchText(text)
    .toLowerCase()
    .split(/[^a-z0-9가-힣_]+/u)
    .map(token => token.trim())
    .filter(token => token.length >= 2);
}

function normalizeSearchText(text: string): string {
  return String(text ?? '').replace(/\s+/g, ' ').trim();
}
