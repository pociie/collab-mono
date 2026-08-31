#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const prettier = require('prettier');
const {
  PATHS,
  REPO_ROOT,
  computedContextDigest,
  computedDigest,
  sha256File,
} = require('./check_work_completion_feedback.cjs');

async function serialize(record) {
  return prettier.format(JSON.stringify(record), {
    parser: 'json',
    printWidth: 100,
    tabWidth: 2,
    useTabs: false,
    endOfLine: 'lf',
    bracketSpacing: true,
  });
}

async function build() {
  const record = JSON.parse(fs.readFileSync(PATHS.example, 'utf8'));
  record.rubricResolution.profileDigest = sha256File(PATHS.profile);
  record.completionContext.subjectDigest = sha256File(
    path.join(REPO_ROOT, record.completionContext.subjectRef),
  );
  for (const binding of record.completionContext.outputBindings)
    binding.digest = sha256File(path.join(REPO_ROOT, binding.ref));
  record.completionContext.contextDigest = computedContextDigest(record.completionContext);
  record.integrity.digest = computedDigest(record);
  return serialize(record);
}

async function run(argv = process.argv.slice(2)) {
  const write = argv.includes('--write');
  const check = argv.includes('--check');
  if (write === check) throw new Error('select exactly one of --write or --check');
  const expected = await build();
  if (write) {
    fs.writeFileSync(PATHS.example, expected);
    process.stdout.write(`${path.relative(process.cwd(), PATHS.example)} updated\n`);
    return;
  }
  const current = fs.readFileSync(PATHS.example, 'utf8');
  if (current !== expected) {
    process.stderr.write('work-completion feedback example is stale; run with --write\n');
    process.exitCode = 1;
    return;
  }
  process.stdout.write('work-completion feedback example is current\n');
}

if (require.main === module)
  run().catch(error => {
    process.stderr.write(`${error.stack || error.message}\n`);
    process.exitCode = 1;
  });

module.exports = { build, run, examplePath: PATHS.example };
