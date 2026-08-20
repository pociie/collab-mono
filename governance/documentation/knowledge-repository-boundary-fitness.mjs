#!/usr/bin/env node

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const defaultRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const rootArgIndex = process.argv.indexOf('--project-root');
const projectRoot = rootArgIndex >= 0 ? resolve(process.argv[rootArgIndex + 1]) : defaultRoot;

export function inspectKnowledgeRepository(root) {
  const stores = [
    {
      role: 'reusable_store',
      root: resolve(root, 'artifacts/knowledge'),
      index: resolve(root, 'artifacts/knowledge/index.md'),
    },
    {
      role: 'contextual_reference',
      root: resolve(root, 'docs/reference'),
      index: resolve(root, 'docs/reference/index.md'),
    },
  ];
  const failures = [];
  const warnings = [];
  const identities = new Map();
  const pages = [];

  for (const store of stores) {
    if (!existsSync(store.root) || !existsSync(store.index)) {
      failures.push(`${store.role}: missing store root or index`);
      continue;
    }
    const index = readFileSync(store.index, 'utf8');
    for (const path of markdownFiles(store.root)) {
      const relativeToStore = relative(store.root, path).replaceAll('\\', '/');
      if (
        relativeToStore === 'README.md' ||
        relativeToStore === 'index.md' ||
        relativeToStore.startsWith('templates/')
      ) {
        continue;
      }
      const content = readFileSync(path, 'utf8');
      const id = content.match(/^- Knowledge ID: `([^`]+)`$/m)?.[1];
      const rel = relative(root, path).replaceAll('\\', '/');
      pages.push({ id, path: rel, role: store.role });
      if (!id) {
        failures.push(`${rel}: missing stable Knowledge ID`);
        continue;
      }
      if (identities.has(id)) {
        failures.push(`${id}: identity collision between ${identities.get(id).path} and ${rel}`);
      } else {
        identities.set(id, { path: rel, role: store.role });
      }
      if (!index.includes(`\`${id}\``)) failures.push(`${rel}: ID is absent from owning index`);

      if (store.role === 'contextual_reference') {
        const modern = /^- Projection profile ref:/m.test(content);
        if (!modern) warnings.push(`${rel}: legacy reference projection profile is not declared`);
        if (/^- Status: `current`$/m.test(content) && !content.includes('## Verification Record')) {
          warnings.push(`${rel}: current legacy reference has no Verification Record`);
        }
      }
    }
  }

  return {
    schemaVersion: 'knowledge-repository-boundary-report/v1',
    status: failures.length ? 'blocked' : warnings.length ? 'accepted_with_warnings' : 'accepted',
    authorityEffect: 'none',
    counts: {
      pages: pages.length,
      reusable: pages.filter(page => page.role === 'reusable_store').length,
      contextualReference: pages.filter(page => page.role === 'contextual_reference').length,
      identities: identities.size,
    },
    blockingViolations: failures,
    warnings,
  };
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

if (resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const report = inspectKnowledgeRepository(projectRoot);
  console.log(JSON.stringify(report, null, 2));
  process.exitCode = report.blockingViolations.length ? 1 : 0;
}
