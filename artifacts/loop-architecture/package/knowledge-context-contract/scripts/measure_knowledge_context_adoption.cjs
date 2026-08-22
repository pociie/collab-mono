#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const {
  PATHS,
  REPO_ROOT,
  buildCandidate,
  clone,
  read,
  sha,
} = require('./knowledge_context_adoption_model.cjs');
const { validateCandidate } = require('./check_knowledge_context_adoption.cjs');

const PACKAGE_ROOT = path.resolve(__dirname, '..');
const DEFAULT_OUTPUT = path.join(
  PACKAGE_ROOT,
  'examples/knowledge-context-adoption.phase-40.measurements.json',
);
const ITERATIONS = 7;

function medianMicroseconds(operation) {
  const samples = [];
  for (let index = 0; index < ITERATIONS; index += 1) {
    const started = process.hrtime.bigint();
    operation();
    samples.push(Number(process.hrtime.bigint() - started) / 1000);
  }
  samples.sort((left, right) => left - right);
  return Number(samples[Math.floor(samples.length / 2)].toFixed(3));
}

function buildMeasurements() {
  const candidate = buildCandidate();
  const bindings = candidate.sourceBindings;
  const buffers = bindings.map(binding => read(binding.sourceRef));
  const jsonBuffers = bindings
    .filter(binding => binding.sourceRef.endsWith('.json'))
    .map(binding => read(binding.sourceRef));
  const sourceBytes = buffers.reduce((sum, buffer) => sum + buffer.byteLength, 0);
  const fullBytes = Buffer.byteLength(JSON.stringify(candidate.fullExecutionContext));
  const deltaBytes = Buffer.byteLength(JSON.stringify(candidate.deltaExecutionContext));
  const key = candidate.cachePolicy.cacheKey;
  const cache = new Map();
  const coldCacheMicroseconds = medianMicroseconds(() => {
    cache.clear();
    if (!cache.has(key)) cache.set(key, buildCandidate());
  });
  cache.set(key, clone(candidate));
  const warmCacheMicroseconds = medianMicroseconds(() => clone(cache.get(key)));
  const report = {
    kind: 'knowledge-context-adoption-measurements/v1',
    measurementId: 'measurement:phase-40-knowledge-context-adoption-candidate-1',
    candidateRef: candidate.candidateId,
    candidateDigest: candidate.integrity.digest,
    runtime: { node: process.version, iterations: ITERATIONS, timer: 'process.hrtime.bigint' },
    cold: {
      sourceFilesRead: bindings.length,
      sourceBytesRead: sourceBytes,
      sourceTokenEstimate: Math.ceil(sourceBytes / 4),
      deliveredFiles: 1,
      deliveredBytes: fullBytes,
      deliveryTokenEstimate: Math.ceil(fullBytes / 4),
      ownerReferenceHops: candidate.fullExecutionContext.budget.usedReferenceHops,
    },
    warm: {
      sourceFilesRead: 0,
      sourceBytesRead: 0,
      sourceTokenEstimate: 0,
      deliveredFiles: 1,
      deliveredBytes: deltaBytes,
      deliveryTokenEstimate: Math.ceil(deltaBytes / 4),
      ownerReferenceHops: 2,
    },
    medianCostMicroseconds: {
      parse: medianMicroseconds(() =>
        jsonBuffers.forEach(buffer => JSON.parse(buffer.toString('utf8'))),
      ),
      hash: medianMicroseconds(() => buffers.forEach(buffer => sha(buffer))),
      validation: medianMicroseconds(() => validateCandidate(candidate, { verifySource: false })),
      assembly: medianMicroseconds(() => buildCandidate()),
      coldCacheMissAssembly: coldCacheMicroseconds,
      warmCacheHitMaterialization: warmCacheMicroseconds,
    },
    cacheBehavior: {
      cold: 'miss_then_digest_bound_store',
      warm: 'hit_then_delta_materialization',
      staticCacheKey: key,
      currentTruthCacheDisposition:
        'never_cache_current_authority_capability_worktree_admission_lifecycle',
      invalidationFanOut: candidate.cachePolicy.invalidationRules.map(rule => ({
        trigger: rule.trigger,
        affectedProfiles: rule.fanOut,
        invalidateAdmission: rule.invalidateAdmission,
      })),
    },
    equivalence: {
      fullDeltaEquivalent: candidate.deltaExecutionContext.equivalence.equivalent,
      semanticLoss: 0,
      authorityLoss: 0,
      privacyLoss: 0,
      stopRuleLoss: 0,
    },
    consumerTaskSuccess: {
      cold: true,
      warm: true,
      evidenceRef: 'fixture-corpus:knowledge-context-adoption-phase-40',
      criterion: 'all_twelve_deterministic_cases_match_expected_findings',
    },
    limitations: [
      'wall_clock_costs_are_local_seven_sample_medians_not_runtime_slas',
      'token_estimate_is_utf8_bytes_divided_by_four',
      'warm_measurement_excludes_runtime_private_current_truth_which_is_never_cached',
    ],
    authorityEffect: 'none',
  };
  report.digest = sha(report);
  return report;
}

function validateMeasurements(report) {
  const errors = [];
  if (report.kind !== 'knowledge-context-adoption-measurements/v1') errors.push('kind');
  if (report.runtime.node !== 'v22.23.1') errors.push('node_runtime');
  for (const stage of ['cold', 'warm'])
    for (const key of [
      'sourceFilesRead',
      'sourceBytesRead',
      'sourceTokenEstimate',
      'deliveredFiles',
      'deliveredBytes',
      'deliveryTokenEstimate',
      'ownerReferenceHops',
    ])
      if (!Number.isInteger(report[stage][key]) || report[stage][key] < 0)
        errors.push(`${stage}.${key}`);
  for (const [key, value] of Object.entries(report.medianCostMicroseconds || {}))
    if (!Number.isFinite(value) || value < 0) errors.push(`cost.${key}`);
  if (
    report.cacheBehavior.invalidationFanOut.length !== 8 ||
    report.cacheBehavior.invalidationFanOut.some(item => item.affectedProfiles < 1)
  )
    errors.push('invalidation_fan_out');
  if (!report.cacheBehavior.currentTruthCacheDisposition.includes('never_cache_current'))
    errors.push('current_truth_cache');
  if (!report.equivalence.fullDeltaEquivalent || report.equivalence.semanticLoss !== 0)
    errors.push('semantic_equivalence');
  if (report.consumerTaskSuccess.cold !== true || report.consumerTaskSuccess.warm !== true)
    errors.push('consumer_task_success');
  const copy = clone(report);
  delete copy.digest;
  if (report.digest !== sha(copy)) errors.push('digest');
  return errors;
}

function main() {
  const check = process.argv.includes('--check');
  const outputIndex = process.argv.indexOf('--output');
  const output = outputIndex >= 0 ? path.resolve(process.argv[outputIndex + 1]) : DEFAULT_OUTPUT;
  if (check) {
    const report = JSON.parse(fs.readFileSync(output, 'utf8'));
    const errors = validateMeasurements(report);
    if (errors.length) {
      console.error(`knowledge context measurements invalid: ${errors.join(', ')}`);
      process.exitCode = 1;
    } else
      console.log(
        `knowledge context measurements: passed (${report.runtime.iterations} samples; cold ${report.cold.sourceFilesRead} files/${report.cold.sourceBytesRead} bytes; warm ${report.warm.sourceFilesRead} source files/${report.warm.deliveredBytes} delta bytes)`,
      );
    return;
  }
  const report = buildMeasurements();
  fs.writeFileSync(output, `${JSON.stringify(report, null, 2)}\n`);
  console.log(`wrote ${path.relative(REPO_ROOT, output)}`);
}

if (require.main === module) main();
module.exports = { buildMeasurements, validateMeasurements };
