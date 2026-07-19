#!/usr/bin/env node

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { relative, resolve } from 'node:path';

const DEFAULT_MANIFEST = 'e2e/resources/routing-knowledge-manifest.json';
const DEFAULT_LIMIT = 5;

export function retrieveRoutingKnowledge(input) {
  const manifestPath = resolve(process.cwd(), input.manifestPath ?? DEFAULT_MANIFEST);
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  const query = normalizeSearchText(
    [input.query, input.workspacePath, ...(input.contextRefKinds ?? [])].filter(Boolean).join(' '),
  );
  const queryTokens = tokenize(query);
  const limit = input.limit ?? DEFAULT_LIMIT;
  const mode = input.mode ?? 'mix';
  const scored = manifest.documents
    .map(document => ({
      document,
      score: scoreDocument(document, queryTokens, mode),
    }))
    .filter(entry => entry.score > 0)
    .sort((left, right) => right.score - left.score)
    .slice(0, limit);

  const documents = scored.map(entry => ({
    id: entry.document.id,
    kind: entry.document.kind,
    sourcePath: entry.document.sourcePath,
    scenarioId: entry.document.scenarioId,
    title: entry.document.title,
    tags: entry.document.tags,
    policyHints: entry.document.policyHints,
    score: Number(entry.score.toFixed(3)),
    excerpt: entry.document.excerpt,
  }));

  return {
    provider: 'local_manifest',
    mode,
    query,
    documentCount: manifest.documentCount,
    documents,
    policyHints: unique(documents.flatMap(document => document.policyHints ?? [])),
    similarScenarios: documents
      .filter(document => document.kind === 'routing_scenario')
      .map(document => ({
        id: document.scenarioId ?? document.id,
        title: document.title,
        sourcePath: document.sourcePath,
        score: document.score,
      })),
    knownFailures: documents
      .filter(document => document.tags.includes('failure'))
      .map(document => ({
        id: document.id,
        title: document.title,
        sourcePath: document.sourcePath,
        score: document.score,
      })),
  };
}

function scoreDocument(document, queryTokens, mode) {
  const textTokens = tokenize(
    [
      document.title,
      document.sourcePath,
      ...(document.headings ?? []),
      ...(document.tags ?? []),
      ...(document.policyHints ?? []),
      document.searchText,
    ]
      .filter(Boolean)
      .join(' '),
  );
  const textSet = new Set(textTokens);
  const overlap = queryTokens.filter(token => textSet.has(token));
  const phraseBoost = phraseScore(document, queryTokens);
  const tagBoost = tagScore(document.tags ?? [], queryTokens);
  const kindBoost = kindScore(document.kind, mode);
  const policyBoost = (document.policyHints ?? []).length * 0.08;
  return overlap.length + phraseBoost + tagBoost + kindBoost + policyBoost;
}

function phraseScore(document, queryTokens) {
  const text = [document.title, document.sourcePath, document.searchText, ...(document.tags ?? [])]
    .join(' ')
    .toLowerCase();
  let score = 0;
  const phrases = [
    ['permission_gate', ['permission', 'gate', '권한', '승인', '수락', '거절']],
    ['coordination', ['subagent', 'coordination', '조정', '의견']],
    ['workspace_write', ['docs', '문서', '작성', 'workspace', 'edit', 'write']],
    ['design_gallery', ['디자인', '시안', 'image', 'gallery', 'frontend', 'ui']],
    ['rag', ['rag', 'lightrag', 'knowledge', 'retrieval', '검색']],
  ];
  for (const [needle, relatedTokens] of phrases) {
    if (text.includes(needle) && relatedTokens.some(token => queryTokens.includes(token))) {
      score += 1.4;
    }
  }
  return score;
}

function tagScore(tags, queryTokens) {
  let score = 0;
  const tagTerms = {
    approval: ['승인', '수락', '거절', '권한', 'approval', 'reject'],
    'permission-gate': ['권한', '승인', 'permission', 'gate'],
    coordination: ['subagent', '조정', 'coordination', 'orchestrator'],
    'workspace-write': ['docs', '문서', '작성', '수정', 'workspace', 'edit'],
    'design-artifact': ['디자인', '시안', 'image', 'frontend', 'ui'],
    routing: ['라우팅', 'routing', 'route'],
    rag: ['rag', 'lightrag', 'knowledge', '검색'],
  };
  for (const tag of tags) {
    const terms = tagTerms[tag] ?? [];
    if (terms.some(term => queryTokens.includes(term))) score += 0.7;
  }
  return score;
}

function kindScore(kind, mode) {
  if (mode === 'local' && (kind === 'routing_scenario' || kind === 'domain_source')) return 0.4;
  if (mode === 'global' && kind === 'plan_document') return 0.6;
  if (mode === 'hybrid' && (kind === 'plan_document' || kind === 'routing_scenario')) return 0.5;
  if (mode === 'mix') return 0.3;
  return 0;
}

function tokenize(text) {
  return normalizeSearchText(text)
    .toLowerCase()
    .split(/[^a-z0-9가-힣_]+/u)
    .map(token => token.trim())
    .filter(token => token.length >= 2);
}

function normalizeSearchText(text) {
  return String(text ?? '')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseArgs(argv) {
  const parsed = {
    limit: DEFAULT_LIMIT,
    mode: 'mix',
    contextRefKinds: [],
  };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--query') {
      parsed.query = argv[++index];
    } else if (arg === '--manifest') {
      parsed.manifestPath = argv[++index];
    } else if (arg === '--limit') {
      parsed.limit = Number(argv[++index]);
    } else if (arg === '--mode') {
      parsed.mode = argv[++index];
    } else if (arg === '--workspace-path') {
      parsed.workspacePath = argv[++index];
    } else if (arg === '--context-kind') {
      parsed.contextRefKinds.push(argv[++index]);
    } else if (arg === '--help') {
      printHelp();
      process.exit(0);
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }
  if (!parsed.query) throw new Error('--query is required');
  return parsed;
}

function printHelp() {
  console.log(
    [
      'Usage: node e2e/scripts/routing/routing-knowledge-query.mjs --query <text> [options]',
      '',
      'Options:',
      `  --manifest <path>        Manifest path. Default: ${DEFAULT_MANIFEST}`,
      `  --limit <count>          Result limit. Default: ${DEFAULT_LIMIT}`,
      '  --mode <mode>            local | global | hybrid | naive | mix. Default: mix',
      '  --workspace-path <path>  Workspace path hint.',
      '  --context-kind <kind>    Context kind hint. Can be provided multiple times.',
    ].join('\n'),
  );
}

function unique(values) {
  return [...new Set(values)];
}

const isCli = process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1]);
if (isCli) {
  const args = parseArgs(process.argv.slice(2));
  const result = retrieveRoutingKnowledge(args);
  console.log(
    JSON.stringify(
      {
        ...result,
        manifest: relative(
          process.cwd(),
          resolve(process.cwd(), args.manifestPath ?? DEFAULT_MANIFEST),
        ),
      },
      null,
      2,
    ),
  );
}
