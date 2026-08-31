#!/usr/bin/env node
'use strict';

const fs = require('node:fs');

const REQUIRED_CACHE_KEYS = new Set([
  'checker_implementation',
  'tool_runtime',
  'schema',
  'source',
  'configuration',
  'owner_rule',
  'route_catalog',
  'dependency_closure',
]);
const REQUIRED_CACHE_EXCLUSIONS = new Set([
  'authority',
  'capability',
  'effect_outcome',
  'acknowledgement',
  'readback',
  'worktree_ownership',
  'settlement',
]);
const MUTABLE_CLASSES = new Set([
  'mutable_authority',
  'mutable_capability',
  'mutable_effect',
  'mutable_settlement',
]);

function matches(selector, changedPath) {
  if (selector.endsWith('/**')) {
    const prefix = selector.slice(0, -3);
    return changedPath === prefix || changedPath.startsWith(`${prefix}/`);
  }
  return selector === changedPath;
}

function validateProfile(profile) {
  const findings = [];
  const add = (code, message) => findings.push({ code, message });
  if (profile.kind !== 'artifact-governance-optimization-profile/v1' || profile.schemaVersion !== 1)
    add('identity', 'profile must identify v1');
  if (profile.authorityEffect !== 'none') add('authority_effect', 'authorityEffect must be none');
  if (
    profile.selection?.strategy !== 'changed_path_bidirectional_dependency_closure' ||
    profile.selection?.emptyChangeBehavior !== 'full' ||
    !Number.isInteger(profile.selection?.fullCanaryEvery) ||
    profile.selection.fullCanaryEvery < 1
  )
    add(
      'selection_policy',
      'selection requires bidirectional closure, full empty behavior, and a positive canary interval',
    );
  if (
    !Number.isInteger(profile.parallelism?.maxWorkers) ||
    profile.parallelism.maxWorkers < 1 ||
    profile.parallelism.maxWorkers > 32
  )
    add('worker_bound', 'parallel maxWorkers must be between 1 and 32');
  for (const [group, limit] of Object.entries(profile.parallelism?.groupLimits || {})) {
    if (!group || !Number.isInteger(limit) || limit < 1 || limit > 32)
      add('group_limit', `parallel group ${group || '<empty>'} requires a 1..32 limit`);
  }
  const checkers = Array.isArray(profile.checkers) ? profile.checkers : [];
  const ids = checkers.map(item => item.id);
  if (!ids.length || new Set(ids).size !== ids.length)
    add('checker_ids', 'checker ids must be non-empty and unique');
  const byId = new Map(checkers.map(item => [item.id, item]));
  for (const checker of checkers) {
    if (
      !Array.isArray(checker.command) ||
      !checker.command.length ||
      checker.command.some(part => typeof part !== 'string' || !part)
    )
      add('checker_command', `${checker.id} requires a non-empty argv command`);
    if (
      !Array.isArray(checker.readSelectors) ||
      !checker.readSelectors.length ||
      checker.readSelectors.some(item => item.startsWith('/') || item.includes('..'))
    )
      add('read_selector', `${checker.id} requires portable read selectors`);
    for (const dependency of checker.dependencies || [])
      if (!byId.has(dependency) || dependency === checker.id)
        add('dependency', `${checker.id} has invalid dependency ${dependency}`);
    if (!Object.hasOwn(profile.parallelism?.groupLimits || {}, checker.parallelGroup))
      add('parallel_group', `${checker.id} uses an unbounded parallel group`);
    if (MUTABLE_CLASSES.has(checker.freshnessClass) && checker.cacheable)
      add(
        'mutable_cache',
        `${checker.id} cannot cache mutable authority/capability/effect/settlement facts`,
      );
  }
  const visiting = new Set();
  const visited = new Set();
  function visit(id) {
    if (visiting.has(id)) {
      add('dependency_cycle', `checker dependency cycle includes ${id}`);
      return;
    }
    if (visited.has(id)) return;
    visiting.add(id);
    for (const dependency of byId.get(id)?.dependencies || []) visit(dependency);
    visiting.delete(id);
    visited.add(id);
  }
  for (const id of ids) visit(id);
  const keys = new Set(profile.cache?.keyDimensions || []);
  const exclusions = new Set(profile.cache?.excludedDimensions || []);
  for (const key of REQUIRED_CACHE_KEYS)
    if (!keys.has(key)) add('cache_key', `cache key is missing ${key}`);
  for (const key of REQUIRED_CACHE_EXCLUSIONS)
    if (!exclusions.has(key)) add('cache_exclusion', `cache exclusions are missing ${key}`);
  for (const key of keys)
    if (exclusions.has(key)) add('cache_overlap', `cache key and exclusion overlap at ${key}`);
  if (profile.noWrite?.trackedOutputAllowed !== false)
    add('no_write', 'check-only execution cannot write tracked output');
  if (
    !Number.isInteger(profile.propertyBudget?.maxTopLevelProperties) ||
    !Number.isInteger(profile.propertyBudget?.maxRecursiveProperties) ||
    profile.propertyBudget.maxTopLevelProperties < 1 ||
    profile.propertyBudget.maxRecursiveProperties < profile.propertyBudget.maxTopLevelProperties ||
    !Number.isInteger(profile.propertyBudget?.maxDepth) ||
    profile.propertyBudget.maxDepth < 1 ||
    !Number.isInteger(profile.propertyBudget?.maxInlineBytes) ||
    profile.propertyBudget.maxInlineBytes < 1024
  )
    add('property_budget', 'property budgets must be positive and recursively consistent');
  if (
    profile.propertyBudget?.maxMetricDimensions !== 6 ||
    profile.propertyBudget?.maxMetricSeriesPerWorkloadCell !== 256
  )
    add(
      'telemetry_budget',
      'metric budgets must remain six dimensions and 256 series per workload cell',
    );
  return findings;
}

function selectCheckers(profile, changedPaths, runSequence, forceFull = false) {
  const checkers = profile.checkers;
  const byId = new Map(checkers.map(item => [item.id, item]));
  const dependents = new Map(checkers.map(item => [item.id, []]));
  for (const checker of checkers)
    for (const dependency of checker.dependencies) dependents.get(dependency).push(checker.id);
  const canary = runSequence > 0 && runSequence % profile.selection.fullCanaryEvery === 0;
  const full = forceFull || canary || changedPaths.length === 0;
  const selected = new Set(
    full
      ? checkers.map(item => item.id)
      : checkers
          .filter(item =>
            item.readSelectors.some(selector =>
              changedPaths.some(changedPath => matches(selector, changedPath)),
            ),
          )
          .map(item => item.id),
  );
  const queue = [...selected];
  while (queue.length) {
    const id = queue.shift();
    for (const related of [...(byId.get(id)?.dependencies || []), ...(dependents.get(id) || [])]) {
      if (!selected.has(related)) {
        selected.add(related);
        queue.push(related);
      }
    }
  }
  return { selected, scope: full ? 'full' : 'incremental', canary };
}

function batchesFor(profile, selected) {
  const byId = new Map(profile.checkers.map(item => [item.id, item]));
  const remaining = new Set(selected);
  const completed = new Set();
  const batches = [];
  while (remaining.size) {
    const ready = [...remaining]
      .filter(id =>
        byId.get(id).dependencies.every(dep => !selected.has(dep) || completed.has(dep)),
      )
      .sort();
    if (!ready.length) throw new Error('dependency cycle prevented execution planning');
    const batch = [];
    const resources = new Set();
    const groupCounts = new Map();
    for (const id of ready) {
      const checker = byId.get(id);
      if (batch.length >= profile.parallelism.maxWorkers) break;
      if (checker.exclusiveResources.some(resource => resources.has(resource))) continue;
      const count = groupCounts.get(checker.parallelGroup) || 0;
      if (count >= profile.parallelism.groupLimits[checker.parallelGroup]) continue;
      batch.push(id);
      checker.exclusiveResources.forEach(resource => resources.add(resource));
      groupCounts.set(checker.parallelGroup, count + 1);
    }
    if (!batch.length) batch.push(ready[0]);
    batches.push(batch);
    for (const id of batch) {
      remaining.delete(id);
      completed.add(id);
    }
  }
  return batches;
}

function buildPlan(profile, input) {
  const findings = validateProfile(profile);
  if (findings.length) return { valid: false, findings };
  const changedPaths = [...new Set(input.changedPaths || [])].sort();
  if (
    changedPaths.some(
      changedPath =>
        typeof changedPath !== 'string' ||
        !changedPath ||
        changedPath.startsWith('/') ||
        changedPath.split('/').includes('..'),
    )
  )
    return {
      valid: false,
      findings: [{ code: 'changed_path', message: 'changed paths must be canonical and relative' }],
    };
  if (!Number.isInteger(input.runSequence || 0) || (input.runSequence || 0) < 0)
    return {
      valid: false,
      findings: [{ code: 'run_sequence', message: 'runSequence must be a non-negative integer' }],
    };
  const knownCacheDimensions = new Set([
    ...profile.cache.keyDimensions,
    ...profile.cache.excludedDimensions,
  ]);
  const unknownInvalidations = (input.invalidatedCacheDimensions || []).filter(
    item => !knownCacheDimensions.has(item),
  );
  if (unknownInvalidations.length)
    return {
      valid: false,
      findings: [
        {
          code: 'cache_dimension',
          message: `unknown invalidated cache dimensions: ${unknownInvalidations.sort().join(', ')}`,
        },
      ],
    };
  const selection = selectCheckers(
    profile,
    changedPaths,
    input.runSequence || 0,
    input.forceFull || false,
  );
  const invalidated = new Set(input.invalidatedCacheDimensions || []);
  const selectedCheckers = [...selection.selected].sort();
  const cacheDecisions = selectedCheckers.map(id => {
    const checker = profile.checkers.find(item => item.id === id);
    let disposition = 'eligible';
    let reason = 'immutable inputs may reuse an exact content-addressed result';
    if (!checker.cacheable || MUTABLE_CLASSES.has(checker.freshnessClass)) {
      disposition = 'fresh_required';
      reason = `freshness class ${checker.freshnessClass} is not cacheable`;
    } else if ([...invalidated].some(key => profile.cache.keyDimensions.includes(key))) {
      disposition = 'miss_required';
      reason = 'one or more cache-key dimensions changed';
    } else if ([...invalidated].some(key => profile.cache.excludedDimensions.includes(key))) {
      disposition = 'fresh_required';
      reason = 'mutable excluded facts require fresh owner observation';
    }
    return { checkerId: id, disposition, reason };
  });
  return {
    valid: true,
    kind: 'artifact-governance-execution-plan/v1',
    authorityEffect: 'none',
    scope: selection.scope,
    fullCanary: selection.canary,
    changedPaths,
    selectedCheckers,
    batches: batchesFor(profile, selection.selected).map((checkerIds, index) => ({
      index,
      checkerIds,
    })),
    cacheDecisions,
    executesCommands: false,
  };
}

function main() {
  const at = key => process.argv.indexOf(key);
  if (at('--profile') < 0 || !process.argv[at('--profile') + 1]) {
    process.stderr.write(
      'usage: artifact_governance_execution_plan.cjs --profile <json> [--changed path] [--run-sequence n] [--invalidate dimension] [--full]\n',
    );
    process.exitCode = 2;
    return;
  }
  const profile = JSON.parse(fs.readFileSync(process.argv[at('--profile') + 1], 'utf8'));
  const values = flag =>
    process.argv.flatMap((value, index) =>
      value === flag && process.argv[index + 1] ? [process.argv[index + 1]] : [],
    );
  const result = buildPlan(profile, {
    changedPaths: values('--changed'),
    invalidatedCacheDimensions: values('--invalidate'),
    runSequence: at('--run-sequence') >= 0 ? Number(process.argv[at('--run-sequence') + 1]) : 0,
    forceFull: process.argv.includes('--full'),
  });
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
  if (!result.valid) process.exitCode = 1;
}

if (require.main === module) main();
module.exports = { buildPlan, matches, validateProfile };
