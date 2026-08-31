#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const childProcess = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const {
  ACTIVE_REPOSITORY_RUNTIME,
  REPOSITORY_NODE_ENGINE_REF,
  REPOSITORY_NODE_SELECTOR_REF,
  SharedInventory,
  REQUIRED_CHECKER_GENERATION_SOURCES,
  REQUIRED_NESTED_GENERATION_SOURCES,
  assertRepositoryNodeRuntime,
  buildCheckerExecutionModel,
  digestValue,
  evaluateCheckerExecutionModel,
  resolveRepositoryRuntime,
  selectCheckers,
  withIntegrity,
} = require('./shared_checker_execution_model.cjs');
const { readIdentity, verifyFormatterIdentity } = require('./render_prettier_json.cjs');
const {
  CHECKER_MODEL_REF,
  SOURCE_CATALOG_REF,
  buildCandidate,
} = require('../../../execution-preparation/tool-capability-resolution/tool-adapter/scripts/phase55_engineering_operation_model.cjs');

const repoRoot = path.resolve(__dirname, '../../../../..');
const fixtureRef =
  'artifacts/agent-loop/improvement/engineering-optimization/fixtures/checker-execution-model-fixtures.json';
const corpus = JSON.parse(fs.readFileSync(path.join(repoRoot, fixtureRef), 'utf8'));
const formatterIdentity = readIdentity(repoRoot);
const selectorBytes = fs.readFileSync(path.join(repoRoot, REPOSITORY_NODE_SELECTOR_REF));
const packageManifestBytes = fs.readFileSync(path.join(repoRoot, REPOSITORY_NODE_ENGINE_REF));
const repositoryRuntime = resolveRepositoryRuntime(selectorBytes, packageManifestBytes);
assert.deepEqual(repositoryRuntime, ACTIVE_REPOSITORY_RUNTIME);
assert.equal(repositoryRuntime.selectedVersion, '22.22.0');
assert.equal(repositoryRuntime.engineRange, '>=22.22 <23');
assert.equal(repositoryRuntime.inputs.engine.jsonPointer, '/engines/node');
assert.equal(repositoryRuntime.executablePathStored, false);
assert.ok(
  !JSON.stringify(repositoryRuntime).includes(process.execPath),
  'tracked runtime identity must not retain the executable path',
);
assert.throws(
  () => assertRepositoryNodeRuntime(repositoryRuntime, '24.16.0'),
  /repository_node_runtime_mismatch/,
);
assert.throws(
  () => resolveRepositoryRuntime(Buffer.from('v22.22.0\n'), packageManifestBytes),
  /repository_node_selector_invalid/,
);
const incompatiblePackage = JSON.parse(packageManifestBytes.toString('utf8'));
incompatiblePackage.engines.node = '>=24.0 <25';
assert.throws(
  () => resolveRepositoryRuntime(selectorBytes, Buffer.from(JSON.stringify(incompatiblePackage))),
  /repository_node_selector_engine_mismatch/,
);
const unboundedPackage = JSON.parse(packageManifestBytes.toString('utf8'));
unboundedPackage.engines.node = '>=22';
assert.throws(
  () => resolveRepositoryRuntime(selectorBytes, Buffer.from(JSON.stringify(unboundedPackage))),
  /repository_node_engine_range_invalid/,
);
assert.doesNotThrow(() => verifyFormatterIdentity(repoRoot));

const mismatchedFormatterIdentity = structuredClone(formatterIdentity);
mismatchedFormatterIdentity.lockedFormatter.executable.digest = `sha256:${'0'.repeat(64)}`;
assert.throws(
  () => verifyFormatterIdentity(repoRoot, { identity: mismatchedFormatterIdentity }),
  /formatter_identity_digest_mismatch:install\.formatter_executable/,
);

const missingFormatterIdentity = structuredClone(formatterIdentity);
missingFormatterIdentity.lockedFormatter.executable.ref =
  'node_modules/prettier/bin/missing-prettier.cjs';
assert.throws(
  () => verifyFormatterIdentity(repoRoot, { identity: missingFormatterIdentity }),
  /formatter_identity_source_missing:install\.formatter_executable/,
);

const missingFormatterConfigIdentity = structuredClone(formatterIdentity);
missingFormatterConfigIdentity.packageRunner.config.ref =
  'config/formatting/missing-prettier.config.js';
assert.throws(
  () => verifyFormatterIdentity(repoRoot, { identity: missingFormatterConfigIdentity }),
  /formatter_identity_source_missing:source\.config/,
);

const { model, catalog } = buildCheckerExecutionModel(repoRoot);
assert.deepEqual(evaluateCheckerExecutionModel(model, repoRoot), []);

const operationCatalog = JSON.parse(
  fs.readFileSync(path.join(repoRoot, SOURCE_CATALOG_REF), 'utf8'),
);
const operationGeneratorRef = REQUIRED_NESTED_GENERATION_SOURCES[0];
for (const [sourceRef, role] of [
  [REPOSITORY_NODE_SELECTOR_REF, 'repository_node_selector'],
  [REPOSITORY_NODE_ENGINE_REF, 'repository_node_engine_range'],
]) {
  assert.ok(
    catalog.inventorySources.some(source => source.path === sourceRef && source.role === role),
    `${sourceRef} must be an explicit checker-catalog runtime leaf`,
  );
  assert.ok(
    operationCatalog.repositorySources.some(
      source => source.path === sourceRef && source.role === role,
    ),
    `${sourceRef} must be an explicit operation-catalog runtime leaf`,
  );
  assert.ok(
    model.inventory.entries.some(entry => entry.path === sourceRef),
    `${sourceRef} must be serialized in the checker model inventory`,
  );
}
for (const sourceRef of REQUIRED_CHECKER_GENERATION_SOURCES) {
  assert.ok(
    catalog.inventorySources.some(source => source.path === sourceRef),
    `${sourceRef} must be present in its checker source catalog`,
  );
}
assert.ok(
  operationCatalog.repositorySources.some(
    source => source.path === operationGeneratorRef && source.role === 'phase_55_binding_generator',
  ),
  `${operationGeneratorRef} must be present in its operation source catalog`,
);
for (const sourceRef of [
  ...REQUIRED_CHECKER_GENERATION_SOURCES,
  ...REQUIRED_NESTED_GENERATION_SOURCES,
]) {
  assert.ok(
    model.inventory.entries.some(entry => entry.path === sourceRef),
    `${sourceRef} must be serialized in the checker model inventory`,
  );
}

for (const sourceRef of REQUIRED_CHECKER_GENERATION_SOURCES) {
  const omittedCatalog = structuredClone(catalog);
  omittedCatalog.inventorySources = omittedCatalog.inventorySources.filter(
    source => source.path !== sourceRef,
  );
  assert.throws(
    () => buildCheckerExecutionModel(repoRoot, { catalog: omittedCatalog }),
    new RegExp(`required_generation_source_missing:${sourceRef.replaceAll('.', '\\.')}`),
    `omitting ${sourceRef} must stop model generation`,
  );
}

const omittedOperationCatalog = structuredClone(operationCatalog);
omittedOperationCatalog.repositorySources = omittedOperationCatalog.repositorySources.filter(
  source => source.path !== operationGeneratorRef,
);
const omittedOperationInventory = new SharedInventory(repoRoot);
omittedOperationInventory.bytesByPath.set(
  SOURCE_CATALOG_REF,
  Buffer.from(JSON.stringify(omittedOperationCatalog)),
);
assert.throws(
  () => buildCheckerExecutionModel(repoRoot, { inventory: omittedOperationInventory }),
  /required_generation_source_role_invalid/,
  'omitting the operation generator must stop checker model generation',
);
assert.throws(
  () => buildCandidate(repoRoot, { catalog: omittedOperationCatalog }),
  /required_generation_source_missing/,
  'omitting the operation generator must stop binding and packet generation',
);

const deterministicRunner = () => ({
  status: 0,
  signal: null,
  stdout: '{"findings":[]}\n',
  stderr: '',
});
const chainControlModel = buildCheckerExecutionModel(repoRoot, {
  runner: deterministicRunner,
}).model;
const chainControl = buildCandidate(repoRoot);
for (const sourceRef of [
  ...REQUIRED_CHECKER_GENERATION_SOURCES,
  ...REQUIRED_NESTED_GENERATION_SOURCES,
]) {
  const changedInventory = new SharedInventory(repoRoot);
  changedInventory.bytesByPath.set(
    sourceRef,
    Buffer.concat([
      fs.readFileSync(path.join(repoRoot, sourceRef)),
      Buffer.from('\n// byte-change\n'),
    ]),
  );
  const changedModel = buildCheckerExecutionModel(repoRoot, {
    inventory: changedInventory,
    runner: deterministicRunner,
  }).model;
  assert.notEqual(
    digestValue(changedModel),
    digestValue(chainControlModel),
    `${sourceRef} byte changes must invalidate the checker model identity`,
  );

  const contentDigestOverrides = new Map([[CHECKER_MODEL_REF, digestValue(changedModel)]]);
  if (sourceRef === operationGeneratorRef) {
    contentDigestOverrides.set(sourceRef, changedInventory.digest(sourceRef));
  }
  const changedChain = buildCandidate(repoRoot, { contentDigestOverrides });
  assert.notEqual(
    digestValue(changedChain.candidate),
    digestValue(chainControl.candidate),
    `${sourceRef} byte changes must invalidate the operation binding identity`,
  );
  assert.notEqual(
    digestValue(changedChain.phase60),
    digestValue(chainControl.phase60),
    `${sourceRef} byte changes must invalidate the Phase 60 packet identity`,
  );
}

const runtimeSourceMutations = [
  {
    ref: REPOSITORY_NODE_SELECTOR_REF,
    bytes: Buffer.from(repositoryRuntime.selectedVersion),
  },
  {
    ref: REPOSITORY_NODE_ENGINE_REF,
    bytes: Buffer.from(`${packageManifestBytes.toString('utf8').trimEnd()}\n\n`),
  },
];
for (const mutation of runtimeSourceMutations) {
  const changedInventory = new SharedInventory(repoRoot);
  changedInventory.bytesByPath.set(mutation.ref, mutation.bytes);
  const changedRuntime = resolveRepositoryRuntime(
    mutation.ref === REPOSITORY_NODE_SELECTOR_REF ? mutation.bytes : selectorBytes,
    mutation.ref === REPOSITORY_NODE_ENGINE_REF ? mutation.bytes : packageManifestBytes,
  );
  const changedModel = buildCheckerExecutionModel(repoRoot, {
    inventory: changedInventory,
    repositoryRuntime: changedRuntime,
    runner: deterministicRunner,
  }).model;
  assert.notEqual(changedRuntime.identityDigest, repositoryRuntime.identityDigest);
  assert.notEqual(digestValue(changedModel), digestValue(chainControlModel));
  const contentDigestOverrides = new Map([
    [CHECKER_MODEL_REF, digestValue(changedModel)],
    [mutation.ref, changedInventory.digest(mutation.ref)],
  ]);
  const changedChain = buildCandidate(repoRoot, {
    contentDigestOverrides,
    repositoryRuntime: changedRuntime,
  });
  assert.notEqual(digestValue(changedChain.candidate), digestValue(chainControl.candidate));
  assert.notEqual(digestValue(changedChain.phase60), digestValue(chainControl.phase60));
}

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
  'artifacts/agent-loop/execution-preparation/tool-capability-resolution/tool-adapter/schemas/engineering-operation-binding.schema.json',
]);
assert.deepEqual(selected, ['checker:engineering-operation-binding']);

const executionFailureModel = buildCheckerExecutionModel(repoRoot, {
  runner: () => ({ status: 1, signal: null, stdout: '', stderr: 'simulated failure' }),
}).model;
assert.equal(executionFailureModel.equivalence.equivalent, true);
assert.equal(executionFailureModel.qualification.status, 'not_qualified');
assert.ok(
  executionFailureModel.execution.full.normalizedFindings.some(
    finding => finding.code === 'checker_execution_failure',
  ),
  'a real DAG subprocess failure is normalized and cannot qualify',
);

const allChangedPaths = catalog.inventorySources.map(source => source.path);
const matchingNonzeroModel = buildCheckerExecutionModel(repoRoot, {
  changedPaths: allChangedPaths,
  runner: () => ({
    status: 1,
    signal: null,
    stdout: '',
    stderr: 'matching simulated nonzero',
  }),
}).model;
assert.equal(matchingNonzeroModel.equivalence.selectedClosureStatus, 'matching');
assert.equal(matchingNonzeroModel.equivalence.findingStatus, 'matching');
assert.equal(matchingNonzeroModel.equivalence.perCheckerResultStatus, 'matching');
assert.equal(matchingNonzeroModel.equivalence.exitStatus, 'matching');
assert.equal(matchingNonzeroModel.equivalence.equivalent, true);
assert.equal(matchingNonzeroModel.equivalence.fullExitCode, 1);
assert.equal(matchingNonzeroModel.equivalence.changeScopedExitCode, 1);
assert.equal(matchingNonzeroModel.qualification.status, 'not_qualified');

let mismatchedNonzeroInvocation = 0;
const mismatchedNonzeroModel = buildCheckerExecutionModel(repoRoot, {
  changedPaths: allChangedPaths,
  runner: () => {
    mismatchedNonzeroInvocation += 1;
    return {
      status: mismatchedNonzeroInvocation === catalog.checkers.length + 1 ? 2 : 1,
      signal: null,
      stdout: '',
      stderr: 'matching simulated nonzero',
    };
  },
}).model;
assert.equal(mismatchedNonzeroModel.equivalence.selectedClosureStatus, 'matching');
assert.equal(mismatchedNonzeroModel.equivalence.findingStatus, 'matching');
assert.equal(mismatchedNonzeroModel.equivalence.perCheckerResultStatus, 'mismatched');
assert.equal(mismatchedNonzeroModel.equivalence.exitStatus, 'matching');
assert.equal(mismatchedNonzeroModel.equivalence.equivalent, false);
assert.equal(mismatchedNonzeroModel.qualification.status, 'not_qualified');

const bindingById = model.dag.checkerBindings.reduce(
  (bindings, binding) => bindings.set(binding.id, binding),
  new Map(),
);
const nodeBinding = model.dag.checkerBindings.find(binding => binding.runtime.runtime === 'node');
const pythonBinding = model.dag.checkerBindings.find(
  binding => binding.runtime.runtime === 'python3',
);
assert.equal(nodeBinding.runtime.versionDigest, repositoryRuntime.identityDigest);
assert.equal(nodeBinding.cacheKeyInputs.tool_runtime_digest, repositoryRuntime.identityDigest);
assert.notEqual(pythonBinding.runtime.versionDigest, repositoryRuntime.identityDigest);
assert.equal(
  pythonBinding.cacheKeyInputs.tool_runtime_digest,
  pythonBinding.runtime.versionDigest,
  'Python runtime observation remains independently identified',
);

const hiddenToolRuntimeDrift = structuredClone(model);
const driftedNodeBinding = hiddenToolRuntimeDrift.dag.checkerBindings.find(
  binding => binding.runtime.runtime === 'node',
);
driftedNodeBinding.runtime.versionDigest = `sha256:${'0'.repeat(64)}`;
driftedNodeBinding.cacheKeyInputs.tool_runtime_digest = driftedNodeBinding.runtime.versionDigest;
driftedNodeBinding.cacheKey = digestValue(driftedNodeBinding.cacheKeyInputs);
assert.ok(
  evaluateCheckerExecutionModel(withIntegrity(hiddenToolRuntimeDrift), repoRoot).some(
    finding => finding.code === 'checker_repository_runtime_digest_stale',
  ),
  'hidden Node tool_runtime_digest drift must fail closed',
);
const catalogMutation = structuredClone(catalog);
catalogMutation.boundedParallelism.maximumWorkers += 1;
const catalogMutationModel = buildCheckerExecutionModel(repoRoot, {
  catalog: catalogMutation,
  changedPaths: allChangedPaths,
}).model;
for (const binding of catalogMutationModel.dag.checkerBindings) {
  assert.notEqual(
    binding.cacheKey,
    bindingById.get(binding.id).cacheKey,
    `catalog mutation must invalidate ${binding.id}`,
  );
}
for (const execution of [
  catalogMutationModel.execution.full,
  catalogMutationModel.execution.changeScoped,
])
  assert.ok(
    execution.results.every(
      result =>
        result.cache.status === 'bypassed_fresh_execution' && result.cache.invalidationVerified,
    ),
    'catalog mutation must force fresh execution',
  );

const routeMutation = structuredClone(catalog);
routeMutation.semanticDomainRoutes
  .find(route => route.semanticDomain === 'runtime_capability_tools_and_environment')
  .checkerIds.push('checker:operational-observability');
const baselineRouteSelection = selectCheckers(catalog, [
  'artifacts/agent-loop/execution-preparation/tool-capability-resolution/tool-adapter/schemas/engineering-operation-binding.schema.json',
]);
const mutatedRouteSelection = selectCheckers(routeMutation, [
  'artifacts/agent-loop/execution-preparation/tool-capability-resolution/tool-adapter/schemas/engineering-operation-binding.schema.json',
]);
assert.deepEqual(baselineRouteSelection, ['checker:engineering-operation-binding']);
assert.deepEqual(mutatedRouteSelection, [
  'checker:engineering-operation-binding',
  'checker:operational-observability',
]);
const routeMutationModel = buildCheckerExecutionModel(repoRoot, {
  catalog: routeMutation,
  changedPaths: [
    'artifacts/agent-loop/execution-preparation/tool-capability-resolution/tool-adapter/schemas/engineering-operation-binding.schema.json',
  ],
}).model;
for (const binding of routeMutationModel.dag.checkerBindings) {
  assert.notEqual(
    binding.cacheKey,
    bindingById.get(binding.id).cacheKey,
    `route mutation must invalidate ${binding.id}`,
  );
}
for (const execution of [
  routeMutationModel.execution.full,
  routeMutationModel.execution.changeScoped,
])
  assert.ok(
    execution.results.every(
      result =>
        result.cache.status === 'bypassed_fresh_execution' && result.cache.invalidationVerified,
    ),
    'route mutation must force fresh execution',
  );

const equivalenceFailureModel = buildCheckerExecutionModel(repoRoot, {
  changedPaths: [
    'artifacts/agent-loop/execution-preparation/tool-capability-resolution/tool-adapter/schemas/engineering-operation-binding.schema.json',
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
  else if (mutation === 'catalog_digest_mutation') {
    candidate.dag.checkerBindings[0].cacheKeyInputs.catalog_digest = zero;
    candidate.dag.checkerBindings[0].cacheKey = digestValue(
      candidate.dag.checkerBindings[0].cacheKeyInputs,
    );
  } else if (mutation === 'route_digest_mutation') {
    candidate.dag.checkerBindings[0].cacheKeyInputs.semantic_domain_route_digest = zero;
    candidate.dag.checkerBindings[0].cacheKey = digestValue(
      candidate.dag.checkerBindings[0].cacheKeyInputs,
    );
  } else if (mutation === 'unchanged_key_forgery') {
    candidate.dag.checkerBindings[0].cacheKeyInputs.catalog_digest = zero;
  } else if (mutation === 'stale_input_digest')
    candidate.dag.checkerBindings[0].inputBindings[0].digest = zero;
  else if (mutation === 'missing_executable')
    candidate.dag.checkerBindings[0].implementation.ref =
      'artifacts/agent-loop/improvement/engineering-optimization/scripts/missing-checker.cjs';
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
  const sourceModels = {
    positive: model,
    matching_nonzero: matchingNonzeroModel,
    mismatched_nonzero: mismatchedNonzeroModel,
  };
  const candidate = structuredClone(sourceModels[fixture.source || 'positive']);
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
  for (const unexpectedFinding of fixture.unexpectedFindings || [])
    assert.ok(
      findings.every(finding => finding.code !== unexpectedFinding),
      `${fixture.id}: did not expect ${unexpectedFinding}, got ${findings
        .map(finding => finding.code)
        .join(', ')}`,
    );
}

const generatedRefs = [
  CHECKER_MODEL_REF,
  'artifacts/agent-loop/execution-preparation/tool-capability-resolution/tool-adapter/examples/engineering-operation-binding.phase-55.candidate.json',
  'artifacts/agent-loop/execution-preparation/tool-capability-resolution/tool-adapter/examples/phase-60-readiness.phase-55.example.json',
];
const frozenOutputBytes = new Map(
  generatedRefs.map(ref => [ref, fs.readFileSync(path.join(repoRoot, ref))]),
);

function runRuntimeMismatchProbe(executable, expectedVersion, entryRef, arguments_) {
  assert.ok(executable, `runtime-private Node ${expectedVersion} executable is required`);
  const versionProbe = childProcess.spawnSync(executable, ['-p', 'process.versions.node'], {
    cwd: repoRoot,
    encoding: 'utf8',
  });
  assert.equal(versionProbe.status, 0);
  assert.equal(versionProbe.stdout.trim(), expectedVersion);
  const result = childProcess.spawnSync(executable, [entryRef, ...arguments_], {
    cwd: repoRoot,
    encoding: 'utf8',
  });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /repository_node_runtime_mismatch/);
  assert.doesNotMatch(result.stderr, /\bis stale\b/);
  assert.equal(result.stdout, '');
  for (const [ref, before] of frozenOutputBytes) {
    assert.ok(
      fs.readFileSync(path.join(repoRoot, ref)).equals(before),
      `${entryRef} under Node ${expectedVersion} must not write ${ref}`,
    );
  }
}

const node24Executable = process.env.COLLAB_PHASE55_NODE24_PATH;
const node26Executable = process.env.COLLAB_PHASE55_NODE26_PATH;
runRuntimeMismatchProbe(
  node24Executable,
  '24.16.0',
  'artifacts/agent-loop/improvement/engineering-optimization/scripts/generate_checker_execution_model.cjs',
  [],
);
runRuntimeMismatchProbe(
  node26Executable,
  '26.0.0',
  'artifacts/agent-loop/execution-preparation/tool-capability-resolution/tool-adapter/scripts/generate_engineering_operation_binding.cjs',
  [],
);
runRuntimeMismatchProbe(
  node24Executable,
  '24.16.0',
  'artifacts/agent-loop/improvement/engineering-optimization/scripts/check_checker_execution_model.cjs',
  ['--pretty'],
);
runRuntimeMismatchProbe(
  node26Executable,
  '26.0.0',
  'artifacts/agent-loop/execution-preparation/tool-capability-resolution/tool-adapter/scripts/check_engineering_operation_binding.cjs',
  ['--pretty'],
);

process.stdout.write(
  `checker execution model tests passed (${corpus.cases.length} executed-DAG fixtures)\n`,
);
