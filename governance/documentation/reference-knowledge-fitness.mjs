#!/usr/bin/env node

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const referenceRoot = resolve(projectRoot, 'docs/reference');
const indexPath = resolve(referenceRoot, 'index.md');
const index = readFileSync(indexPath, 'utf8');
const failures = [];
const warnings = [];
const requiredHeadings = [
  '## Knowledge Identity',
  '## Summary',
  '## Scope And Applicability',
  '## Knowledge Claims',
  '## Sources And Provenance',
  '## Relationships',
  '## Retrieval Cues',
  '## Unknowns And Conflicts',
  '## Invalidation And Refresh',
  '## Non-Authority Boundary',
  '## Change History',
];
const allowedTypes = new Set([
  'concept',
  'system',
  'decision-context',
  'procedure',
  'source-analysis',
  'work-item-research',
  'snapshot',
]);
const allowedStatuses = new Set(['draft', 'current', 'superseded', 'archived']);
const knowledgeIds = new Map();

for (const path of markdownFiles(referenceRoot)) {
  const rel = relative(projectRoot, path).replaceAll('\\', '/');
  if (rel === 'docs/reference/README.md' || rel === 'docs/reference/index.md') continue;
  if (rel.startsWith('docs/reference/templates/')) continue;

  const content = readFileSync(path, 'utf8');
  for (const heading of requiredHeadings) {
    if (!content.includes(heading)) failures.push(`${rel}: missing ${heading}`);
  }

  const id = content.match(/^- Knowledge ID: `([^`]+)`$/m)?.[1];
  const type = content.match(/^- Knowledge type: `([^`]+)`$/m)?.[1];
  const status = content.match(/^- Status: `([^`]+)`$/m)?.[1];
  const reviewed = content.match(/^- Last reviewed: `(\d{4}-\d{2}-\d{2})`$/m)?.[1];
  const revision = content.match(/^- Content revision: (.+)$/m)?.[1];

  if (!id) failures.push(`${rel}: missing stable Knowledge ID`);
  else if (knowledgeIds.has(id)) failures.push(`${rel}: duplicate Knowledge ID ${id}`);
  else knowledgeIds.set(id, rel);
  if (!type || !allowedTypes.has(type)) failures.push(`${rel}: invalid Knowledge type`);
  if (!status || !allowedStatuses.has(status)) failures.push(`${rel}: invalid Status`);
  if (!reviewed) failures.push(`${rel}: missing ISO Last reviewed date`);
  if (!revision) failures.push(`${rel}: missing Content revision`);
  if (id && !index.includes(`\`${id}\``))
    failures.push(`${rel}: Knowledge ID missing from index.md`);
  if (/\/Users\/|\bterm_[0-9a-f-]{12,}\b/i.test(content)) {
    failures.push(`${rel}: contains an absolute local path or mutable terminal handle`);
  }

  for (const heading of [
    '## Verification Record',
    '## Projection Binding',
    '## Execution-context Boundary',
  ]) {
    if (!content.includes(heading)) {
      const finding = `${rel}: legacy page missing ${heading}`;
      warnings.push(finding);
    }
  }
  if (!/^- Review cadence:/m.test(content)) {
    warnings.push(`${rel}: legacy page missing Review cadence`);
  }
  validateStructuredKnowledgeProfile(content, rel);
  validateLocalLinks(path, content, rel);
}

const requiredRouting = {
  'docs/reference/README.md': [
    '# Project Reference Wiki',
    '## Cross-Session And Cross-Worktree Operation',
    'context-resolution/knowledge-context',
    'not limited to GitHub issue research',
    '## Projection And Execution-context Operation',
    'knowledge-projection/v1',
    'execution-context/v1',
  ],
  'docs/reference/index.md': ['# Project Knowledge Index', '## Retrieval Rules'],
  'docs/reference/templates/knowledge-page.md': [
    ...requiredHeadings,
    '## Projection Binding',
    '## Execution-context Boundary',
    '## Context And Domain Facets',
    '## Semantic Model And Typed Relationships',
    '## Projection Materialization Profiles',
    '## Bias And Coverage Assurance',
    'knowledge-projection/v1',
    'execution-context/v1',
    'knowledge-graph-projection/v1',
  ],
};
for (const [rel, snippets] of Object.entries(requiredRouting)) {
  const content = readFileSync(resolve(projectRoot, rel), 'utf8');
  for (const snippet of snippets) {
    if (!content.includes(snippet)) failures.push(`${rel}: missing ${snippet}`);
  }
}

const operatingProfile = readFileSync(
  resolve(projectRoot, 'docs/reference/systems/project-knowledge-context-operation.md'),
  'utf8',
);
for (const snippet of [
  'Projection profile ref:',
  '## Projection Binding',
  'knowledge-projection/v1',
  '## Execution-context Boundary',
  'execution-context/v1',
]) {
  if (!operatingProfile.includes(snippet)) {
    failures.push(
      `docs/reference/systems/project-knowledge-context-operation.md: missing ${snippet}`,
    );
  }
}

if (failures.length > 0) {
  for (const failure of failures) console.error(`[reference knowledge] ${failure}`);
  process.exitCode = 1;
} else {
  console.log(
    `[reference knowledge] ok (${knowledgeIds.size} indexed pages, ${warnings.length} legacy warnings)`,
  );
}
for (const warning of warnings) console.warn(`[reference knowledge] warning: ${warning}`);

function validateStructuredKnowledgeProfile(content, rel) {
  const headings = [
    '## Context And Domain Facets',
    '## Semantic Model And Typed Relationships',
    '## Projection Materialization Profiles',
    '## Bias And Coverage Assurance',
  ];
  if (!headings.some(heading => content.includes(heading))) return;

  for (const heading of headings) {
    if (!content.includes(heading))
      failures.push(`${rel}: incomplete structured profile; missing ${heading}`);
  }
  for (const snippet of [
    '| Facet ID',
    '| Concept ID',
    '| Relation ID',
    '| Profile ID',
    '| Bias ID',
    'knowledge-projection/v1',
    'execution-context/v1',
    'knowledge-graph-projection/v1',
  ]) {
    if (!content.includes(snippet)) {
      failures.push(`${rel}: structured profile missing ${snippet}`);
    }
  }
}

function markdownFiles(root) {
  const found = [];
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    const path = resolve(root, entry.name);
    if (entry.isDirectory()) found.push(...markdownFiles(path));
    else if (entry.isFile() && entry.name.endsWith('.md')) found.push(path);
  }
  return found.sort();
}

function validateLocalLinks(path, content, rel) {
  for (const match of content.matchAll(/\[[^\]]+\]\(([^)]+)\)/g)) {
    const raw = match[1].trim().replace(/^<|>$/g, '');
    if (!raw || raw.startsWith('#') || /^(?:https?:|mailto:)/.test(raw)) continue;
    const target = decodeURIComponent(raw.split('#')[0]);
    if (target && !existsSync(resolve(dirname(path), target))) {
      failures.push(`${rel}: broken local link ${raw}`);
    }
  }
}
