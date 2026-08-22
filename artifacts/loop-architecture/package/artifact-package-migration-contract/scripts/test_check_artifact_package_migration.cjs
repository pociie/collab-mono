#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const { buildCandidate, buildFixtureCorpus } = require('./artifact_package_migration_model.cjs');
const { evaluate, integrityDigest } = require('./check_artifact_package_migration.cjs');

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function reseal(candidate) {
  candidate.integrity.digest = integrityDigest(candidate);
  return candidate;
}

function mutate(candidate, mutation) {
  if (mutation === 'set-dual-write') candidate.relocation.dualWrite = true;
  if (mutation === 'change-destination-digest')
    candidate.relocation.records[0].destinationDigest = `sha256:${'0'.repeat(64)}`;
  if (mutation === 'claim-activation-from-selection')
    candidate.representativeCompositions[0].lifecycle.activation = 'activated';
  if (mutation === 'automatic-promotion')
    candidate.reusableResolution.promotion.status = 'promotion_candidate';
  if (mutation === 'drop-session-control')
    candidate.representativeCompositions = candidate.representativeCompositions.filter(
      item => item.mode !== 'session_control',
    );
  if (mutation === 'drop-loop-inventory') candidate.inventories.loopPackages.pop();
  if (mutation === 'recreate-retired-root') candidate.relocation.roots[0].disposition = 'recreated';
  return reseal(candidate);
}

const source = buildCandidate();
assert.deepEqual(evaluate(source), [], 'current candidate must pass');
for (const fixture of buildFixtureCorpus().cases) {
  const candidate = fixture.mutation === 'none' ? source : mutate(clone(source), fixture.mutation);
  const codes = new Set(evaluate(candidate, { filesystemChecks: false }).map(item => item.id));
  for (const code of fixture.expectedCodes)
    assert(
      codes.has(code),
      `${fixture.caseId} must produce ${code}; observed ${[...codes].join(', ')}`,
    );
}
process.stdout.write('artifact package migration tests passed\n');
