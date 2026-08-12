#!/usr/bin/env node

import { readdirSync, readFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const referenceRoot = resolve(projectRoot, 'docs/reference');
const indexPath = resolve(referenceRoot, 'index.md');
const index = readFileSync(indexPath, 'utf8');
const failures = [];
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
}

const requiredRouting = {
  'docs/reference/README.md': [
    '# Project Reference Wiki',
    '## Cross-Session And Cross-Worktree Operation',
    'knowledge-context-contract',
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
  console.log(`[reference knowledge] ok (${knowledgeIds.size} indexed pages)`);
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
