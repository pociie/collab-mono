#!/usr/bin/env node

import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { deprecatedPackageNames, expectedPackageNames } from './module-boundary-map.mjs';

const root = resolve('.');
const expectedNames = expectedPackageNames();
const deprecatedNames = deprecatedPackageNames();

const escapeRegExp = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const deprecatedPatterns = deprecatedNames.map(name => ({
  name,
  pattern: new RegExp(`${escapeRegExp(name)}(?![\\w-])`),
}));

const readJson = relativePath => {
  const absolutePath = join(root, relativePath);
  if (!existsSync(absolutePath)) {
    throw new Error(`Missing package manifest: ${relativePath}`);
  }
  return JSON.parse(readFileSync(absolutePath, 'utf8'));
};

const failures = [];

for (const [packageDir, expectedName] of expectedNames) {
  const manifestPath = `${packageDir}/package.json`;
  const manifest = readJson(manifestPath);
  if (manifest.name !== expectedName) {
    failures.push(`${manifestPath}: expected name "${expectedName}", found "${manifest.name}"`);
  }
}

const manifestsToScan = [
  'package.json',
  ...[...expectedNames.keys()].map(dir => `${dir}/package.json`),
];
for (const manifestPath of manifestsToScan) {
  const content = readFileSync(join(root, manifestPath), 'utf8');
  for (const { name, pattern } of deprecatedPatterns) {
    if (pattern.test(content)) {
      failures.push(`${manifestPath}: deprecated package name still referenced: ${name}`);
    }
  }
}

if (failures.length) {
  console.error('Package naming fitness failed');
  failures.forEach(failure => console.error(`- ${failure}`));
  process.exit(1);
}

console.log('Package naming fitness passed');
