#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const sourcePath = path.resolve(
  __dirname,
  '../src/adapters/outbound/xstate/xstate-phase-topology-adapter.ts',
);
const source = fs.readFileSync(sourcePath, 'utf8');
assert.match(
  source,
  /import \{ createMachine, initialTransition, transition \} from 'xstate';/u,
  'XState adapter must retain the reviewed pure API import',
);
for (const [name, pattern] of [
  ['actor creation', /\bcreateActor\b/u],
  ['invocation', /\binvoke\s*:/u],
  ['timer', /\bafter\s*:/u],
  ['configured action', /\bactions\s*:/u],
  ['entry effect', /\bentry\s*:/u],
  ['exit effect', /\bexit\s*:/u],
  ['assignment effect', /\bassign\b/u],
  ['promise actor', /\bfromPromise\b/u],
  ['host timer', /\bsetTimeout\b/u],
]) {
  assert.doesNotMatch(source, pattern, `pure XState adapter contains prohibited ${name}`);
}
process.stdout.write('XState adapter surface is pure and effect-free\n');
