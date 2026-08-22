#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const path = require('node:path');
const {
  SharedInventory,
  buildCheckerExecutionModel,
  evaluateCheckerExecutionModel,
  selectCheckers,
} = require('./shared_checker_execution_model.cjs');

const repoRoot = path.resolve(__dirname, '../../../../..');
const { model, catalog } = buildCheckerExecutionModel(repoRoot);
assert.deepEqual(evaluateCheckerExecutionModel(model, repoRoot), []);

const inventory = new SharedInventory(repoRoot);
buildCheckerExecutionModel(repoRoot, { inventory });
buildCheckerExecutionModel(repoRoot, { inventory });
const counts = inventory.snapshotCounts();
assert.equal(counts.reads, 8, 'catalog plus seven inventory paths are read once');
assert.equal(counts.hashes, 8, 'catalog plus seven inventory paths are hashed once');
assert.equal(counts.parses, 5, 'catalog and four JSON sources are parsed once');
assert.equal(counts.validatorCompiles, 3, 'three schema digests compile once');

const selected = selectCheckers(catalog, [
  'artifacts/loop-architecture/package/tool-adapter-contract/schemas/engineering-operation-binding.schema.json',
]);
assert.deepEqual(selected, [
  'checker:engineering-operation-binding',
  'checker:checker-execution-model',
]);

const domainRouteMissing = structuredClone(model);
domainRouteMissing.dag.semanticDomainRoutes = [];
assert.ok(
  evaluateCheckerExecutionModel(domainRouteMissing, repoRoot).some(
    finding => finding.code === 'semantic_domain_route_missing',
  ),
);

const unsafeCache = structuredClone(model);
unsafeCache.cache.exclusions = unsafeCache.cache.exclusions.filter(
  entry => entry !== 'current_authority',
);
assert.ok(
  evaluateCheckerExecutionModel(unsafeCache, repoRoot).some(
    finding => finding.code === 'unsafe_cache_exclusion_missing',
  ),
);

const stale = structuredClone(model);
stale.inventory.entries[0].contentDigest = `sha256:${'0'.repeat(64)}`;
assert.ok(
  evaluateCheckerExecutionModel(stale, repoRoot).some(
    finding => finding.code === 'inventory_source_stale',
  ),
);

const divergent = structuredClone(model);
divergent.equivalence.changeScopedCheckerIds =
  divergent.equivalence.changeScopedCheckerIds.slice(1);
assert.ok(
  evaluateCheckerExecutionModel(divergent, repoRoot).some(
    finding => finding.code === 'deterministic_equivalence_failed',
  ),
);

process.stdout.write(
  'checker execution model tests passed (positive, reuse, DAG, cache, stale, equivalence)\n',
);
