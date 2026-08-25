#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { buildPlan, matches, validateProfile } = require('./artifact_governance_execution_plan.cjs');

const profile = JSON.parse(
  fs.readFileSync(
    path.resolve(__dirname, '../examples/artifact-governance-optimization-profile.example.json'),
    'utf8',
  ),
);
assert.deepEqual(validateProfile(profile), []);
assert.equal(matches('docs/**', 'docs/plan/example.md'), true);
assert.equal(matches('docs/**', 'artifacts/example.md'), false);

const incremental = buildPlan(profile, {
  changedPaths: ['docs/plan/example.md'],
  runSequence: 1,
  invalidatedCacheDimensions: [],
});
assert.equal(incremental.valid, true);
assert.equal(incremental.scope, 'incremental');
assert.deepEqual(incremental.selectedCheckers, [
  'artifact-index',
  'bundle-currentness',
  'documentation-surface',
]);
assert.deepEqual(incremental.batches[0].checkerIds, ['artifact-index']);
assert.deepEqual(incremental.batches[1].checkerIds, [
  'bundle-currentness',
  'documentation-surface',
]);
assert.equal(incremental.executesCommands, false);
assert.equal(
  incremental.cacheDecisions.find(item => item.checkerId === 'bundle-currentness').disposition,
  'fresh_required',
);

const cacheInvalidation = buildPlan(profile, {
  changedPaths: ['docs/plan/example.md'],
  runSequence: 1,
  invalidatedCacheDimensions: ['source'],
});
assert.equal(
  cacheInvalidation.cacheDecisions.find(item => item.checkerId === 'documentation-surface')
    .disposition,
  'miss_required',
);

const authorityInvalidation = buildPlan(profile, {
  changedPaths: ['docs/plan/example.md'],
  runSequence: 1,
  invalidatedCacheDimensions: ['authority'],
});
assert.equal(
  authorityInvalidation.cacheDecisions.find(item => item.checkerId === 'documentation-surface')
    .disposition,
  'fresh_required',
);

const canary = buildPlan(profile, { changedPaths: ['docs/plan/example.md'], runSequence: 20 });
assert.equal(canary.scope, 'full');
assert.equal(canary.fullCanary, true);

const noChanges = buildPlan(profile, { changedPaths: [], runSequence: 1 });
assert.equal(noChanges.scope, 'full');

const cycle = structuredClone(profile);
cycle.checkers[0].dependencies = ['documentation-surface'];
assert.ok(validateProfile(cycle).some(item => item.code === 'dependency_cycle'));

const unsafeCache = structuredClone(profile);
unsafeCache.checkers[1].cacheable = true;
assert.ok(validateProfile(unsafeCache).some(item => item.code === 'mutable_cache'));

const missingExclusion = structuredClone(profile);
missingExclusion.cache.excludedDimensions = missingExclusion.cache.excludedDimensions.filter(
  item => item !== 'settlement',
);
assert.ok(validateProfile(missingExclusion).some(item => item.code === 'cache_exclusion'));

const unboundedWorkers = structuredClone(profile);
unboundedWorkers.parallelism.maxWorkers = 0;
assert.ok(validateProfile(unboundedWorkers).some(item => item.code === 'worker_bound'));

assert.equal(buildPlan(profile, { changedPaths: ['/private/path'] }).valid, false);
assert.equal(
  buildPlan(profile, {
    changedPaths: ['docs/example.md'],
    invalidatedCacheDimensions: ['unknown_dimension'],
  }).valid,
  false,
);

process.stdout.write(
  'artifact governance execution planning tests: PASS (closure, batches, cache fences, canary)\n',
);
