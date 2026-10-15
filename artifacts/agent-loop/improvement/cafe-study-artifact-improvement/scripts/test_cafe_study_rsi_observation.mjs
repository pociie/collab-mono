#!/usr/bin/env node

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { checkRecords } from './check_cafe_study_rsi_observation.mjs';

const owner = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const root = path.resolve(owner, '../../../..');
const load = ref => JSON.parse(fs.readFileSync(path.join(root, ref), 'utf8'));
const fixture = () => {
  const record = load(
    'artifacts/agent-loop/improvement/cafe-study-artifact-improvement/examples/cafe-study-rsi-observation.example.json',
  );
  return {
    record,
    chronology: load(record.baselineRefs[0]),
    catalog: load(record.profileCatalogRef),
    checkRefs: false,
    checkFingerprint: false,
  };
};

test('accepts component-profile RSI observations', () => {
  assert.deepEqual(checkRecords(fixture()), []);
});

test('rejects self-validation', () => {
  const value = fixture();
  value.record.roleSeparation.selfValidation = true;
  assert(checkRecords(value).includes('separation:self-validation-or-role-overlap'));
});

test('rejects an operation not admitted by the selected profile', () => {
  const value = fixture();
  value.catalog.profiles.find(
    profile => profile.profileId === value.record.observations[0].profileId,
  ).allowedCandidateOperations = ['retain'];
  assert(checkRecords(value).some(issue => issue.startsWith('profile:operation-not-allowed:')));
});

test('rejects automatic source mutation', () => {
  const value = fixture();
  value.record.cycleEffect.sourceMutationByCycle = true;
  assert(checkRecords(value).includes('effect:automatic-mutation-promotion-or-acceptance'));
});
