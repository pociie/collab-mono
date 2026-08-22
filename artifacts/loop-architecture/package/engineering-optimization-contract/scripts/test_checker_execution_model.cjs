#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {
  SharedInventory,
  buildCheckerExecutionModel,
  evaluateCheckerExecutionModel,
  selectCheckers,
  withIntegrity,
} = require('./shared_checker_execution_model.cjs');

const repoRoot = path.resolve(__dirname, '../../../../..');
const fixtureRef =
  'artifacts/loop-architecture/package/engineering-optimization-contract/fixtures/checker-execution-model-fixtures.json';
const corpus = JSON.parse(fs.readFileSync(path.join(repoRoot, fixtureRef), 'utf8'));
const { model, catalog } = buildCheckerExecutionModel(repoRoot);
assert.deepEqual(evaluateCheckerExecutionModel(model, repoRoot), []);

const inventory = new SharedInventory(repoRoot);
buildCheckerExecutionModel(repoRoot, { inventory });
const firstCounts = inventory.snapshotCounts();
buildCheckerExecutionModel(repoRoot, { inventory });
assert.deepEqual(
  inventory.snapshotCounts(),
  firstCounts,
  'shared inventory reads, hashes, parses, and schema compilation are reused by digest',
);
assert.ok(firstCounts.reads > 7, 'catalog execution bindings are included in the inventory');

const selected = selectCheckers(catalog, [
  'artifacts/loop-architecture/package/tool-adapter-contract/schemas/engineering-operation-binding.schema.json',
]);
assert.deepEqual(selected, ['checker:engineering-operation-binding']);

const executionFailureModel = buildCheckerExecutionModel(repoRoot, {
  runner: () => ({ status: 1, signal: null, stdout: '', stderr: 'simulated failure' }),
}).model;
assert.equal(executionFailureModel.qualification.status, 'not_qualified');
assert.ok(
  executionFailureModel.execution.full.normalizedFindings.some(
    finding => finding.code === 'checker_execution_failure',
  ),
  'a real DAG subprocess failure is normalized and cannot qualify',
);

const equivalenceFailureModel = buildCheckerExecutionModel(repoRoot, {
  changedPaths: [
    'artifacts/loop-architecture/package/tool-adapter-contract/schemas/engineering-operation-binding.schema.json',
  ],
  runner: (_executable, arguments_) =>
    arguments_[0].includes('operational_observation')
      ? { status: 1, signal: null, stdout: '', stderr: 'full-only checker failure' }
      : { status: 0, signal: null, stdout: 'synthetic pass\n', stderr: '' },
}).model;
assert.equal(equivalenceFailureModel.equivalence.equivalent, false);
assert.equal(equivalenceFailureModel.qualification.status, 'not_qualified');

function mutate(candidate, mutation) {
  const zero = `sha256:${'0'.repeat(64)}`;
  if (mutation === 'none') return;
  if (mutation === 'zero_catalog_digest') candidate.catalogDigest = zero;
  else if (mutation === 'unknown_route')
    candidate.dag.semanticDomainRoutes.push({
      semanticDomain: 'unknown_semantic_domain',
      checkerIds: ['checker:engineering-operation-binding'],
    });
  else if (mutation === 'unknown_checker') candidate.dag.nodes.push('checker:forged');
  else if (mutation === 'forged_finding_digest')
    candidate.execution.full.results[0].normalizedFindingDigest = zero;
  else if (mutation === 'stale_cache_key') candidate.dag.checkerBindings[0].cacheKey = zero;
  else if (mutation === 'stale_input_digest')
    candidate.dag.checkerBindings[0].inputBindings[0].digest = zero;
  else if (mutation === 'missing_executable')
    candidate.dag.checkerBindings[0].implementation.ref =
      'artifacts/loop-architecture/package/engineering-optimization-contract/scripts/missing-checker.cjs';
  else if (mutation === 'execution_failure') {
    candidate.execution.changeScoped.results[0].status = 'failed';
    candidate.execution.changeScoped.results[0].exitCode = 1;
    candidate.execution.changeScoped.exitCode = 1;
  } else if (mutation === 'false_equivalence') {
    candidate.equivalence.equivalent = false;
    candidate.equivalence.changeScopedNormalizedFindingDigest = zero;
  } else if (mutation === 'cache_reused') {
    candidate.execution.full.results[0].cache.status = 'cache_hit';
    candidate.execution.full.results[0].cache.invalidationVerified = false;
  } else throw new Error(`unknown mutation ${mutation}`);
}

for (const fixture of corpus.cases) {
  const candidate = structuredClone(model);
  mutate(candidate, fixture.mutation);
  const findings = evaluateCheckerExecutionModel(withIntegrity(candidate), repoRoot);
  if (fixture.expectedFinding === null) assert.deepEqual(findings, [], fixture.id);
  else
    assert.ok(
      findings.some(finding => finding.code === fixture.expectedFinding),
      `${fixture.id}: expected ${fixture.expectedFinding}, got ${findings
        .map(finding => finding.code)
        .join(', ')}`,
    );
}

process.stdout.write(
  `checker execution model tests passed (${corpus.cases.length} executed-DAG fixtures)\n`,
);
