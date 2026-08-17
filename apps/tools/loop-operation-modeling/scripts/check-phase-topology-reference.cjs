#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const packageRoot = path.resolve(__dirname, '..');
const repositoryRoot = path.resolve(packageRoot, '../../..');
const reference = require('../test-fixtures/phase-topology-reference.json');
const sourcePath = path.join(repositoryRoot, reference.sourceRef);
const source = fs.readFileSync(sourcePath, 'utf8');
const digest = crypto.createHash('sha256').update(source).digest('hex');
assert.equal(digest, reference.sourceSha256, 'phase reference source digest changed');

const transitionBlock = source.match(/ALLOWED_TRANSITIONS\s*=\s*\{([\s\S]*?)\n\}/u)?.[1];
assert.ok(transitionBlock, 'could not find ALLOWED_TRANSITIONS in the Python reference');
const observed = [...transitionBlock.matchAll(/\("([a-z_]+)",\s*"([a-z_]+)"\)/gu)]
  .map(match => [match[1], match[2]])
  .sort((left, right) => left.join('->').localeCompare(right.join('->')));
const expected = [...reference.transitions]
  .map(value => [...value])
  .sort((left, right) => left.join('->').localeCompare(right.join('->')));
assert.deepEqual(observed, expected, 'TypeScript fixture diverges from Python transition reference');
const observedStates = [...new Set(observed.flat())].sort();
assert.deepEqual(
  observedStates,
  [...reference.states].sort(),
  'TypeScript fixture state catalog diverges from the Python transition reference',
);

const domainSourcePath = path.join(packageRoot, 'src/domain/phase-topology.ts');
const transpiledDomain = ts.transpileModule(fs.readFileSync(domainSourcePath, 'utf8'), {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2022,
  },
  fileName: domainSourcePath,
}).outputText;
const evaluatedModule = { exports: {} };
new Function('exports', 'require', 'module', '__filename', '__dirname', transpiledDomain)(
  evaluatedModule.exports,
  require,
  evaluatedModule,
  domainSourcePath,
  path.dirname(domainSourcePath),
);
const actual = evaluatedModule.exports.phaseProtocolTopology.snapshot();
assert.deepEqual(
  [...actual.states].sort(),
  [...reference.states].sort(),
  'actual TypeScript domain states diverge from the digest-bound fixture',
);
assert.deepEqual(
  actual.transitions
    .map(item => [item.from, item.to])
    .sort((left, right) => left.join('->').localeCompare(right.join('->'))),
  expected,
  'actual TypeScript domain transitions diverge from the digest-bound fixture',
);
process.stdout.write(
  `phase topology executable reference parity: ${observedStates.length} states, ${observed.length} transitions\n`,
);
