#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const prettier = require('prettier');
const {
  CANDIDATE_REF,
  FIXTURE_REF,
  REPO_ROOT,
  buildCandidate,
  buildFixtureCorpus,
} = require('./artifact_package_migration_model.cjs');

async function render(value, ref) {
  const file = path.join(REPO_ROOT, ref);
  const config = (await prettier.resolveConfig(file)) || {};
  return prettier.format(JSON.stringify(value), { ...config, filepath: file });
}

async function outputs() {
  return [
    [CANDIDATE_REF, await render(buildCandidate(), CANDIDATE_REF)],
    [FIXTURE_REF, await render(buildFixtureCorpus(), FIXTURE_REF)],
  ];
}

async function main() {
  const check = process.argv.includes('--check');
  const stale = [];
  for (const [ref, content] of await outputs()) {
    const target = path.join(REPO_ROOT, ref);
    if (check) {
      if (!fs.existsSync(target) || fs.readFileSync(target, 'utf8') !== content) stale.push(ref);
    } else {
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, content);
    }
  }
  if (stale.length) {
    process.stderr.write(`generated artifact drift: ${stale.join(', ')}\n`);
    return 1;
  }
  process.stdout.write(
    check ? 'artifact package migration generation is deterministic\n' : `${CANDIDATE_REF}\n`,
  );
  return 0;
}

if (require.main === module)
  main().catch(error => {
    process.stderr.write(`generation failure: ${error.message}\n`);
    process.exitCode = 2;
  });

module.exports = { outputs, render };
