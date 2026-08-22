#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { performance } = require('node:perf_hooks');
const {
  SharedInventory,
  buildCheckerExecutionModel,
  digestValue,
  withIntegrity,
} = require('./shared_checker_execution_model.cjs');

const repoRoot = path.resolve(__dirname, '../../../../..');
let output;
let repetitions = 2;
for (let index = 2; index < process.argv.length; index += 1) {
  if (process.argv[index] === '--output') output = process.argv[++index];
  else if (process.argv[index] === '--repetitions') repetitions = Number(process.argv[++index]);
  else {
    process.stderr.write(`unknown option: ${process.argv[index]}\n`);
    process.exit(2);
  }
}
if (!output || !Number.isInteger(repetitions) || repetitions < 1 || repetitions > 10) {
  process.stderr.write(
    'usage: measure_checker_execution_model.cjs --output <path> [--repetitions 1..10]\n',
  );
  process.exit(2);
}

function subtractCounts(after, before) {
  return Object.fromEntries(Object.keys(after).map(key => [key, after[key] - before[key]]));
}

function measure(condition, sharedInventory) {
  const samples = [];
  for (let index = 0; index < repetitions; index += 1) {
    const inventory = sharedInventory || new SharedInventory(repoRoot);
    const beforeCounts = inventory.snapshotCounts();
    const beforeCpu = process.cpuUsage();
    const beforeRss = process.memoryUsage().rss;
    const started = performance.now();
    const { model } = buildCheckerExecutionModel(repoRoot, { inventory });
    const wallMs = performance.now() - started;
    const cpu = process.cpuUsage(beforeCpu);
    samples.push({
      repetition: index + 1,
      wallMs: Number(wallMs.toFixed(3)),
      cpuMs: Number(((cpu.user + cpu.system) / 1000).toFixed(3)),
      rssDeltaBytes: process.memoryUsage().rss - beforeRss,
      counters: subtractCounts(inventory.snapshotCounts(), beforeCounts),
      resultDigest: digestValue(model),
    });
  }
  return { condition, samples };
}

const warmInventory = new SharedInventory(repoRoot);
buildCheckerExecutionModel(repoRoot, { inventory: warmInventory });
const observedModel = buildCheckerExecutionModel(repoRoot).model;
const receipt = withIntegrity({
  schemaVersion: 'checker-execution-measurement/v1',
  candidateRef:
    'artifacts/loop-architecture/package/engineering-optimization-contract/examples/checker-execution-model.phase-55.example.json',
  capturedAt: new Date().toISOString(),
  environment: {
    nodeRevision: process.version,
    platform: `${process.platform}-${process.arch}`,
    operatingSystemCacheFlushed: false,
    limitation:
      'Cold means a new process-local inventory; operating-system caches were not flushed. Warm follows one unmeasured preparatory projection.',
  },
  repetitions,
  observations: [measure('cold'), measure('warm', warmInventory)],
  comparison: {
    subprocessCount:
      observedModel.execution.full.results.length +
      observedModel.execution.changeScoped.results.length,
    deterministicEquivalence: observedModel.equivalence.equivalent,
    selectedClosureStatus: observedModel.equivalence.selectedClosureStatus,
    findingStatus: observedModel.equivalence.findingStatus,
    perCheckerResultStatus: observedModel.equivalence.perCheckerResultStatus,
    exitStatus: observedModel.equivalence.exitStatus,
    fullExitCode: observedModel.equivalence.fullExitCode,
    changeScopedExitCode: observedModel.equivalence.changeScopedExitCode,
    qualificationStatus: observedModel.qualification.status,
    resultDigest: digestValue(observedModel),
    interpretation: 'observed_run_local_measurement_not_acceptance_or_budget',
  },
  authorityEffect: 'none',
});
const resolved = path.resolve(repoRoot, output);
fs.mkdirSync(path.dirname(resolved), { recursive: true });
fs.writeFileSync(resolved, `${JSON.stringify(receipt, null, 2)}\n`);
process.stdout.write(
  `${JSON.stringify({ output, digest: digestValue(receipt), repetitions }, null, 2)}\n`,
);
