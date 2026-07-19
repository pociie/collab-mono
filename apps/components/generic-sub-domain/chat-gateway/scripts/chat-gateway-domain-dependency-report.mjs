#!/usr/bin/env node

import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, extname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../../../../..');
const reportPath = resolve(projectRoot, '.tmp/metrics/chat-gateway-domain-dependency-report.json');
const ignoredSegments = new Set(['.git', '.turbo', 'dist', 'node_modules', 'coverage']);
const sourceExtensions = new Set(['.ts', '.tsx', '.mts', '.cts']);
const importPattern =
  /\b(?:import|export)\s+(?:type\s+)?(?:[\s\S]*?\s+from\s+)?['"]([^'"]+)['"]|import\s*\(\s*['"]([^'"]+)['"]\s*\)/g;
const featureReadModelPattern = /^@collab\/feature-(conversation|agent-runtime)\/read-model$/;
const featureInboundPattern = /^@collab\/feature-(conversation|agent-runtime)\/inbound$/;

const files = sourceFilesUnder('apps/components/generic-sub-domain/chat-gateway/domain');
const dependencies = [];

for (const file of files) {
  const source = readFileSync(file, 'utf8');
  for (const specifier of importSpecifiers(source)) {
    const readModelMatch = specifier.match(featureReadModelPattern);
    const inboundMatch = specifier.match(featureInboundPattern);
    if (!readModelMatch && !inboundMatch) continue;
    dependencies.push({
      file: relative(projectRoot, file),
      feature: readModelMatch?.[1] ?? inboundMatch?.[1],
      surface: readModelMatch ? 'read-model' : 'inbound',
      specifier,
    });
  }
}

const byFeature = countBy(dependencies, item => `${item.feature}/${item.surface}`);
const byDomainConcept = countBy(dependencies, item => {
  const [, , , , , concept] = item.file.split('/');
  return concept ?? 'unknown';
});

const report = {
  schemaVersion: 1,
  generatedAt: new Date().toISOString(),
  summary: {
    fileCount: files.length,
    dependencyCount: dependencies.length,
    byFeature,
    byDomainConcept,
  },
  dependencies,
  migrationGuidance: [
    'Prefer chat-gateway local domain snapshots when a feature read-model starts driving prompt-run decisions.',
    'Keep feature inbound/composition imports outside chat-gateway domain; use application ports and composition providers instead.',
    'Move repeated feature read-model interpretation into prompt-run or coordination value objects before splitting use-cases further.',
  ],
};

mkdirSync(dirname(reportPath), { recursive: true });
writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`);
console.log(`Chat gateway domain dependency report written: ${relative(projectRoot, reportPath)}`);

function countBy(items, keyFor) {
  return items.reduce((acc, item) => {
    const key = keyFor(item);
    acc[key] = (acc[key] ?? 0) + 1;
    return acc;
  }, {});
}

function sourceFilesUnder(root) {
  const abs = resolve(projectRoot, root);
  if (!existsSync(abs)) return [];
  return visit(abs);
}

function visit(directory) {
  return readdirSync(directory).flatMap(entry => {
    if (ignoredSegments.has(entry)) return [];
    const path = resolve(directory, entry);
    const stat = statSync(path);
    if (stat.isDirectory()) return visit(path);
    if (!stat.isFile()) return [];
    if (!sourceExtensions.has(extname(entry)) || entry.endsWith('.d.ts')) return [];
    if (entry.endsWith('.test.ts') || entry.endsWith('.spec.ts')) return [];
    return [path];
  });
}

function importSpecifiers(source) {
  return [...source.matchAll(importPattern)].map(match => match[1] ?? match[2]).filter(Boolean);
}
