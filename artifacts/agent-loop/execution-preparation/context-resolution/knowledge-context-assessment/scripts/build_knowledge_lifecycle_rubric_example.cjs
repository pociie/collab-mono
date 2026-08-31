#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const {
  METRIC_CATALOG_REF,
  PATHS,
  PROFILE_REF,
  computedDigest,
  sha256File,
} = require('./check_knowledge_lifecycle_rubric.cjs');

const PACKAGE_ROOT = path.resolve(__dirname, '..');
const REPO_ROOT = path.resolve(PACKAGE_ROOT, '../../../../..');

function buildExample() {
  const existing = JSON.parse(fs.readFileSync(PATHS.example, 'utf8'));
  const targetPath = path.resolve(REPO_ROOT, existing.target.targetRef);
  existing.target.targetDigest = sha256File(targetPath);
  existing.rubricResolution.profileRef = PROFILE_REF;
  existing.rubricResolution.profileDigest = sha256File(PATHS.profile);
  existing.rubricResolution.metricCatalogRef = METRIC_CATALOG_REF;
  existing.rubricResolution.metricCatalogDigest = sha256File(PATHS.metricCatalog);
  existing.integrity.digest = computedDigest(existing);
  return existing;
}

function serialize(value) {
  return `${JSON.stringify(value, null, 2)}\n`;
}

function main() {
  const mode = process.argv[2];
  if (!['--write', '--check'].includes(mode)) throw new Error('use --write or --check');
  const built = serialize(buildExample());
  if (mode === '--write') {
    fs.writeFileSync(PATHS.example, built);
    console.log(`wrote ${path.relative(REPO_ROOT, PATHS.example)}`);
    return;
  }
  const current = fs.readFileSync(PATHS.example, 'utf8');
  if (current !== built) {
    console.error('knowledge lifecycle rubric example is stale; run with --write');
    process.exitCode = 1;
  } else console.log('knowledge lifecycle rubric example: current');
}

if (require.main === module) main();
module.exports = { buildExample, serialize };
