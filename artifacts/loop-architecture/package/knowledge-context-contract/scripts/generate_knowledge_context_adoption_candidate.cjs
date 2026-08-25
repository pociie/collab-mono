#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const prettier = require('prettier');
const { buildCandidate, buildFixtureCorpus } = require('./knowledge_context_adoption_model.cjs');

const packageRoot = path.resolve(__dirname, '..');
const candidatePath = path.join(
  packageRoot,
  'examples/knowledge-context-adoption.phase-40.candidate.json',
);
const fixturePath = path.join(
  packageRoot,
  'fixtures/knowledge-context-adoption.phase-40-corpus.json',
);

async function render(value, file) {
  const config = (await prettier.resolveConfig(file)) || {};
  return prettier.format(JSON.stringify(value), { ...config, filepath: file });
}

async function main() {
  const check = process.argv.includes('--check');
  const outputs = [
    [candidatePath, await render(buildCandidate(), candidatePath)],
    [fixturePath, await render(buildFixtureCorpus(), fixturePath)],
  ];
  if (check) {
    const stale = outputs.filter(
      ([file, content]) => !fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== content,
    );
    if (stale.length) {
      for (const [file] of stale)
        console.error(`generated output stale: ${path.relative(packageRoot, file)}`);
      process.exitCode = 1;
      return;
    }
    console.log('knowledge context adoption generated-source parity: passed');
    return;
  }
  for (const [file, content] of outputs) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, content);
    console.log(`wrote ${path.relative(packageRoot, file)}`);
  }
}

if (require.main === module)
  main().catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });
