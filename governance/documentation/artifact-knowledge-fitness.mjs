#!/usr/bin/env node

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const knowledgeRoot = resolve(projectRoot, 'artifacts/knowledge');
const indexPath = resolve(knowledgeRoot, 'index.md');
const failures = [];
const knowledgeIds = new Map();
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
const allowedAuthorities = new Set([
  'owner-document',
  'primary-external',
  'work-item',
  'runtime-observation',
  'secondary',
]);
const allowedVerification = new Set([
  'accepted',
  'accepted-with-limitations',
  'revise',
  'quarantine',
]);
const requiredHeadings = [
  '## Knowledge Identity',
  '## Summary',
  '## Scope And Applicability',
  '## Knowledge Claims',
  '## Sources And Provenance',
  '## Verification Record',
  '## Relationships',
  '## Retrieval Cues',
  '## Unknowns And Conflicts',
  '## Invalidation And Refresh',
  '## Non-Authority Boundary',
  '## Change History',
];

if (!existsSync(knowledgeRoot) || !existsSync(indexPath)) {
  fail('artifacts/knowledge: missing repository root or index.md');
  finish();
} else {
  const index = readFileSync(indexPath, 'utf8');
  const contentPages = markdownFiles(knowledgeRoot).filter(path => {
    const rel = relative(knowledgeRoot, path).replaceAll('\\', '/');
    return rel !== 'README.md' && rel !== 'index.md' && !rel.startsWith('templates/');
  });

  for (const path of contentPages) validatePage(path, index);
  validateRoutingFiles();
  validateIndexLinks(index);
  finish();
}

function validatePage(path, index) {
  const rel = relative(projectRoot, path).replaceAll('\\', '/');
  const content = readFileSync(path, 'utf8');

  for (const heading of requiredHeadings) {
    if (!content.includes(heading)) fail(`${rel}: missing ${heading}`);
  }

  const id = metadata(content, 'Knowledge ID');
  const type = metadata(content, 'Knowledge type');
  const status = metadata(content, 'Status');
  const reviewed = metadata(content, 'Last reviewed');
  const cadence = metadata(content, 'Review cadence');
  const revision = metadata(content, 'Content revision');

  if (!id) fail(`${rel}: missing stable Knowledge ID`);
  else if (knowledgeIds.has(id)) fail(`${rel}: duplicate Knowledge ID ${id}`);
  else knowledgeIds.set(id, rel);
  if (!type || !allowedTypes.has(type)) fail(`${rel}: invalid Knowledge type`);
  if (!status || !allowedStatuses.has(status)) fail(`${rel}: invalid Status`);
  if (!reviewed || !/^\d{4}-\d{2}-\d{2}$/.test(reviewed)) {
    fail(`${rel}: missing ISO Last reviewed date`);
  } else if (Date.parse(`${reviewed}T00:00:00Z`) > Date.now() + 24 * 60 * 60 * 1000) {
    fail(`${rel}: Last reviewed is in the future`);
  }
  if (!cadence) fail(`${rel}: missing Review cadence`);
  if (!revision) fail(`${rel}: missing Content revision`);
  if (id && !index.includes(`\`${id}\``)) fail(`${rel}: Knowledge ID missing from index.md`);

  const sources = new Set();
  for (const line of content.split('\n')) {
    const source = line.match(/^\|\s+`(source:[^`]+)`\s+\|\s+([^|]+)\|/);
    if (!source) continue;
    sources.add(source[1]);
    const authority = source[2].trim();
    if (!allowedAuthorities.has(authority)) {
      fail(`${rel}: source ${source[1]} has invalid authority ${authority}`);
    }
  }
  if (status === 'current' && sources.size < 2) {
    fail(`${rel}: current knowledge requires at least two source records`);
  }

  const claims = content.split('\n').filter(line => /^\|\s+`claim:[^`]+`\s+\|/.test(line));
  if (claims.length === 0) fail(`${rel}: no independently addressable claims`);
  for (const claim of claims) {
    const refs = [...claim.matchAll(/`(source:[^`]+)`/g)].map(match => match[1]);
    if (refs.length === 0) fail(`${rel}: claim lacks source refs: ${claim.slice(0, 100)}`);
    for (const ref of refs) {
      if (!sources.has(ref)) fail(`${rel}: claim references undefined source ${ref}`);
    }
  }

  const verification = content.match(/^- Decision: `([^`]+)`$/m)?.[1];
  if (!verification || !allowedVerification.has(verification)) {
    fail(`${rel}: invalid or missing Verification Record decision`);
  }
  if (status === 'current' && !['accepted', 'accepted-with-limitations'].includes(verification)) {
    fail(`${rel}: current page must have an accepted verification decision`);
  }

  if (
    /\/Users\/|\bterm_[0-9a-f-]{12,}\b|BEGIN (?:RSA |OPENSSH )?PRIVATE KEY|gh[pousr]_[A-Za-z0-9_]{20,}/i.test(
      content,
    )
  ) {
    fail(`${rel}: contains a local path, mutable handle, private key, or token-like secret`);
  }
  if (/\bchain[- ]of[- ]thought\b|raw prompt|private deliberation/i.test(content)) {
    const boundaryOnly = content
      .split('\n')
      .filter(line => /\bchain[- ]of[- ]thought\b|raw prompt|private deliberation/i.test(line))
      .every(line => /do not|does not|must not|never|forbid|outside|cannot|without/i.test(line));
    if (!boundaryOnly) fail(`${rel}: may persist prohibited prompt/private-reasoning content`);
  }

  validateStructuredKnowledgeProfile(content, rel);
  validateLocalLinks(path, content, rel);
}

function validateRoutingFiles() {
  const required = {
    'artifacts/knowledge/README.md': [
      '# Artifact Knowledge Repository',
      '## Task Routing',
      'Knowledge Context Contract',
      'artifacts/agent-loop/**',
      'artifacts/agents/**',
    ],
    'artifacts/knowledge/index.md': ['# Artifact Knowledge Index', '## Retrieval Rules'],
    'artifacts/knowledge/templates/knowledge-page.md': [
      ...requiredHeadings,
      '## Context And Domain Facets',
      '## Semantic Model And Typed Relationships',
      '## Projection Materialization Profiles',
      '## Bias And Coverage Assurance',
      'knowledge-projection/v1',
      'execution-context/v1',
      'knowledge-graph-projection/v1',
    ],
    'artifacts/knowledge/templates/architecture-decision-record.md': [
      '## Status',
      '## Context And Decision Drivers',
      '## Considered Options',
      '## Tradeoffs And Consequences',
      '## Validation And Revisit',
    ],
    'artifacts/knowledge/templates/tool-capability-profile.md': [
      '## Capability Map',
      '## Project Use',
      '## Version And Freshness',
      '## Failure And Recovery Boundaries',
    ],
  };
  for (const [rel, snippets] of Object.entries(required)) {
    const path = resolve(projectRoot, rel);
    if (!existsSync(path)) {
      fail(`${rel}: missing required routing/template file`);
      continue;
    }
    const content = readFileSync(path, 'utf8');
    for (const snippet of snippets) {
      if (!content.includes(snippet)) fail(`${rel}: missing ${snippet}`);
    }
    validateLocalLinks(path, content, rel);
  }
}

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
      fail(`${rel}: incomplete structured profile; missing ${heading}`);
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
      fail(`${rel}: structured profile missing ${snippet}`);
    }
  }
}

function validateIndexLinks(index) {
  for (const [id, rel] of knowledgeIds) {
    if (!index.includes(`\`${id}\``)) fail(`${rel}: not discoverable from index.md`);
  }
}

function validateLocalLinks(path, content, rel) {
  for (const match of content.matchAll(/\[[^\]]+\]\(([^)]+)\)/g)) {
    const raw = match[1].trim().replace(/^<|>$/g, '');
    if (!raw || raw.startsWith('#') || /^(?:https?:|mailto:)/.test(raw)) continue;
    const target = decodeURIComponent(raw.split('#')[0]);
    if (!target) continue;
    if (!existsSync(resolve(dirname(path), target))) fail(`${rel}: broken local link ${raw}`);
  }
}

function metadata(content, label) {
  const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return content.match(new RegExp('^- ' + escaped + ': `([^`]+)`$', 'm'))?.[1];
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

function fail(message) {
  failures.push(message);
}

function finish() {
  if (failures.length > 0) {
    for (const failure of failures) console.error(`[artifact knowledge] ${failure}`);
    process.exitCode = 1;
  } else {
    console.log(`[artifact knowledge] ok (${knowledgeIds.size} indexed pages)`);
  }
}
