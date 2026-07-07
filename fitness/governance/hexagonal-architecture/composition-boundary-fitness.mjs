#!/usr/bin/env node

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, extname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const applicationRoots = [
  'apps/components/chat-gateway/application',
  'apps/web/react/src/application',
];
const ignoredSegments = new Set(['.git', '.turbo', 'dist', 'node_modules', 'coverage']);
const sourceExtensions = new Set(['.ts', '.tsx', '.mts', '.cts']);
const compositionImportPattern = /from\s+['"]@collab\/feature-[^'"]+\/composition['"]|import\(\s*['"]@collab\/feature-[^'"]+\/composition['"]\s*\)/g;

const violations = [];

for (const root of applicationRoots) {
  for (const file of sourceFilesUnder(root)) {
    const source = readFileSync(resolve(projectRoot, file), 'utf8');
    for (const match of source.matchAll(compositionImportPattern)) {
      const line = source.slice(0, match.index).split(/\r?\n/).length;
      violations.push(`${file}:${line}: application layer must depend on inbound/read-model/local ports, not feature composition`);
    }
  }
}

if (violations.length > 0) {
  console.error('Composition boundary fitness failed.');
  console.error(violations.join('\n'));
  process.exit(1);
}

console.log('Composition boundary fitness passed');

function sourceFilesUnder(root) {
  const abs = resolve(projectRoot, root);
  if (!existsSync(abs)) return [];
  return visit(abs).map(file => relative(projectRoot, file));
}

function visit(directory) {
  return readdirSync(directory).flatMap(entry => {
    if (ignoredSegments.has(entry)) return [];
    const path = resolve(directory, entry);
    const stat = statSync(path);
    if (stat.isDirectory()) return visit(path);
    if (!stat.isFile()) return [];
    return sourceExtensions.has(extname(entry)) && !entry.endsWith('.d.ts') ? [path] : [];
  });
}
