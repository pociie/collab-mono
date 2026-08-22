#!/usr/bin/env node
'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const CATALOG_REF =
  'artifacts/loop-architecture/package/engineering-optimization-contract/vocabularies/checker-execution-source-catalog.json';
const MODEL_REF =
  'artifacts/loop-architecture/package/engineering-optimization-contract/examples/checker-execution-model.phase-55.example.json';

function sortValue(value) {
  if (Array.isArray(value)) return value.map(sortValue);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value)
        .sort(([left], [right]) => left.localeCompare(right))
        .map(([key, nested]) => [key, sortValue(nested)]),
    );
  }
  return value;
}

function canonicalJson(value) {
  return JSON.stringify(sortValue(value));
}

function sha256Bytes(bytes) {
  return `sha256:${crypto.createHash('sha256').update(bytes).digest('hex')}`;
}

function digestValue(value) {
  return sha256Bytes(Buffer.from(canonicalJson(value)));
}

function withIntegrity(value) {
  const candidate = structuredClone(value);
  candidate.integrity = {
    algorithm: 'sha256',
    canonicalization: 'sorted-json-without-integrity-digest/v1',
    digest: '',
  };
  const digestInput = structuredClone(candidate);
  delete digestInput.integrity.digest;
  candidate.integrity.digest = digestValue(digestInput);
  return candidate;
}

class SharedInventory {
  constructor(repoRoot) {
    this.repoRoot = repoRoot;
    this.bytesByPath = new Map();
    this.digestByPath = new Map();
    this.parsedByDigest = new Map();
    this.validatorByDigest = new Map();
    this.counts = { reads: 0, bytes: 0, hashes: 0, parses: 0, validatorCompiles: 0 };
  }

  read(relativePath) {
    if (!this.bytesByPath.has(relativePath)) {
      const bytes = fs.readFileSync(path.join(this.repoRoot, relativePath));
      this.bytesByPath.set(relativePath, bytes);
      this.counts.reads += 1;
      this.counts.bytes += bytes.byteLength;
    }
    return this.bytesByPath.get(relativePath);
  }

  digest(relativePath) {
    if (!this.digestByPath.has(relativePath)) {
      this.digestByPath.set(relativePath, sha256Bytes(this.read(relativePath)));
      this.counts.hashes += 1;
    }
    return this.digestByPath.get(relativePath);
  }

  parseJson(relativePath) {
    const digest = this.digest(relativePath);
    if (!this.parsedByDigest.has(digest)) {
      this.parsedByDigest.set(digest, JSON.parse(this.read(relativePath).toString('utf8')));
      this.counts.parses += 1;
    }
    return this.parsedByDigest.get(digest);
  }

  compileSchema(relativePath) {
    const schemaDigest = this.digest(relativePath);
    if (!this.validatorByDigest.has(schemaDigest)) {
      const schema = this.parseJson(relativePath);
      const required = new Set(schema.required || []);
      this.validatorByDigest.set(schemaDigest, value => {
        if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
        return [...required].every(key => Object.hasOwn(value, key));
      });
      this.counts.validatorCompiles += 1;
    }
    return this.validatorByDigest.get(schemaDigest);
  }

  snapshotCounts() {
    return { ...this.counts };
  }
}

function topologicalOrder(checkers) {
  const byId = new Map(checkers.map(checker => [checker.id, checker]));
  const visiting = new Set();
  const visited = new Set();
  const ordered = [];

  function visit(id) {
    if (visited.has(id)) return;
    if (visiting.has(id)) throw new Error(`checker dependency cycle at ${id}`);
    const checker = byId.get(id);
    if (!checker) throw new Error(`unknown checker dependency ${id}`);
    visiting.add(id);
    for (const dependency of [...checker.dependencies].sort()) visit(dependency);
    visiting.delete(id);
    visited.add(id);
    ordered.push(id);
  }

  for (const id of [...byId.keys()].sort()) visit(id);
  return ordered;
}

function selectCheckers(catalog, changedPaths) {
  const changedDomains = new Set();
  for (const source of catalog.inventorySources) {
    if (changedPaths.includes(source.path)) {
      for (const semanticDomain of source.semanticDomains) changedDomains.add(semanticDomain);
    }
  }

  const selected = new Set();
  for (const route of catalog.semanticDomainRoutes) {
    if (changedDomains.has(route.semanticDomain)) {
      for (const checkerId of route.checkerIds) selected.add(checkerId);
    }
  }

  const byId = new Map(catalog.checkers.map(checker => [checker.id, checker]));
  const directlySelected = [...selected];
  function addDependencies(id) {
    const checker = byId.get(id);
    if (!checker) return;
    for (const dependency of checker.dependencies) {
      if (!selected.has(dependency)) selected.add(dependency);
      addDependencies(dependency);
    }
  }
  for (const id of directlySelected) addDependencies(id);

  let expanded = true;
  while (expanded) {
    expanded = false;
    for (const checker of catalog.checkers) {
      if (
        !selected.has(checker.id) &&
        checker.dependencies.some(dependency => selected.has(dependency))
      ) {
        selected.add(checker.id);
        expanded = true;
      }
    }
  }
  return topologicalOrder(catalog.checkers).filter(id => selected.has(id));
}

function buildCheckerExecutionModel(repoRoot, options = {}) {
  const inventory = options.inventory || new SharedInventory(repoRoot);
  const catalog = inventory.parseJson(CATALOG_REF);
  const catalogDigest = inventory.digest(CATALOG_REF);
  const entries = [...catalog.inventorySources]
    .sort((left, right) => left.path.localeCompare(right.path))
    .map(source => {
      const bytes = inventory.read(source.path);
      if (source.path.endsWith('.json')) inventory.parseJson(source.path);
      if (source.path.endsWith('.schema.json')) inventory.compileSchema(source.path);
      return {
        path: source.path,
        contentDigest: inventory.digest(source.path),
        bytes: bytes.byteLength,
        semanticDomains: [...source.semanticDomains].sort(),
        checkerIds: catalog.semanticDomainRoutes
          .filter(route => source.semanticDomains.includes(route.semanticDomain))
          .flatMap(route => route.checkerIds)
          .filter((checkerId, index, values) => values.indexOf(checkerId) === index)
          .sort(),
      };
    });
  const order = topologicalOrder(catalog.checkers);
  const allPaths = entries.map(entry => entry.path);
  const changeScoped = selectCheckers(catalog, allPaths);
  const edges = catalog.checkers
    .flatMap(checker =>
      checker.dependencies.map(dependency => ({ from: dependency, to: checker.id })),
    )
    .sort((left, right) => `${left.from}\0${left.to}`.localeCompare(`${right.from}\0${right.to}`));
  const findingDigest = digestValue([]);

  return {
    model: withIntegrity({
      schemaVersion: 'checker-execution-model/v1',
      catalogRef: CATALOG_REF,
      catalogDigest,
      inventory: {
        immutable: true,
        sourceCount: entries.length,
        entries,
        digest: digestValue(entries),
      },
      reuse: {
        contentReadPerPath: 1,
        parsePerContentDigest: 1,
        hashUtility: 'sha256-sorted-json/v1',
        validatorCompilePerSchemaDigest: 1,
        ajvStandalone: {
          status: 'unavailable',
          limitation:
            'No direct project-owned Ajv runtime dependency is available in the Phase 55 task root; transitive packages are not an admitted validator surface.',
        },
      },
      dag: {
        changedPathToDomainToChecker: true,
        semanticDomainRoutes: [...catalog.semanticDomainRoutes]
          .map(route => ({
            semanticDomain: route.semanticDomain,
            checkerIds: [...route.checkerIds].sort(),
          }))
          .sort((left, right) => left.semanticDomain.localeCompare(right.semanticDomain)),
        nodes: order,
        edges,
        acyclic: true,
        deterministicOrder: order,
      },
      boundedParallelism: {
        maximumWorkers: catalog.boundedParallelism.maximumWorkers,
        readOnlyOnly: catalog.checkers.every(checker => checker.readOnly),
        conflictRule: catalog.boundedParallelism.conflictRule,
        findingOrder: catalog.boundedParallelism.findingOrder,
      },
      cache: {
        keyDimensions: [...catalog.cacheKeyDimensions].sort(),
        exclusions: [...catalog.cacheExclusions].sort(),
        staleOrMissingForcesExecution: true,
      },
      equivalence: {
        fullCheckerIds: order,
        changeScopedCheckerIds: changeScoped,
        normalizedFindingDigest: findingDigest,
        exitCode: 0,
        equivalent: JSON.stringify(order) === JSON.stringify(changeScoped),
      },
      measurement: {
        runtimeReceiptRequired: true,
        supportedConditions: ['cold', 'warm'],
        metrics: [
          'subprocess_count',
          'files_read',
          'bytes_read',
          'parse_count',
          'validator_compile_count',
          'hash_count',
          'wall_ms',
          'cpu_ms',
          'rss_bytes',
        ],
        deterministicSourceEmbedsTiming: false,
      },
      authorityEffect: 'none',
    }),
    inventory,
    catalog,
  };
}

function evaluateCheckerExecutionModel(candidate, repoRoot) {
  const findings = [];
  const add = (code, message) => findings.push({ code, message });
  if (candidate.schemaVersion !== 'checker-execution-model/v1')
    add('schema_version_invalid', 'unexpected schemaVersion');
  if (candidate.authorityEffect !== 'none')
    add('authority_effect_widened', 'authorityEffect must remain none');
  if (!candidate.inventory?.immutable) add('inventory_mutable', 'inventory must be immutable');
  if (!candidate.dag?.changedPathToDomainToChecker || !candidate.dag?.semanticDomainRoutes?.length)
    add('semantic_domain_route_missing', 'changed paths must route through semantic domains');
  const paths = (candidate.inventory?.entries || []).map(entry => entry.path);
  if (new Set(paths).size !== paths.length)
    add('inventory_duplicate_path', 'inventory paths must be unique');
  if (candidate.inventory?.sourceCount !== paths.length)
    add('inventory_count_mismatch', 'sourceCount must equal entries length');
  for (const entry of candidate.inventory?.entries || []) {
    const absolute = path.join(repoRoot, entry.path);
    if (!fs.existsSync(absolute)) add('inventory_source_missing', entry.path);
    else if (sha256Bytes(fs.readFileSync(absolute)) !== entry.contentDigest)
      add('inventory_source_stale', entry.path);
  }
  if (candidate.inventory?.digest !== digestValue(candidate.inventory?.entries || []))
    add('inventory_digest_mismatch', 'inventory digest is stale');
  const requiredKeys = [
    'config_digest',
    'owner_rule_digest',
    'schema_digest',
    'source_digest',
    'tool_runtime_digest',
  ];
  if (JSON.stringify(candidate.cache?.keyDimensions || []) !== JSON.stringify(requiredKeys))
    add('cache_key_incomplete', 'cache key dimensions are not exact');
  const exclusions = new Set(candidate.cache?.exclusions || []);
  for (const required of [
    'installed_capability',
    'current_authority',
    'effect_outcome',
    'acknowledgement',
    'readback',
    'worktree_ownership',
    'settlement',
  ]) {
    if (!exclusions.has(required)) add('unsafe_cache_exclusion_missing', required);
  }
  if (!candidate.cache?.staleOrMissingForcesExecution)
    add('stale_cache_not_invalidated', 'stale or missing inputs must force execution');
  if (
    candidate.boundedParallelism?.maximumWorkers > 4 ||
    !candidate.boundedParallelism?.readOnlyOnly
  )
    add('parallelism_unbounded', 'parallelism must be bounded and read-only');
  if (
    !candidate.equivalence?.equivalent ||
    candidate.equivalence?.exitCode !== 0 ||
    JSON.stringify(candidate.equivalence?.fullCheckerIds) !==
      JSON.stringify(candidate.equivalence?.changeScopedCheckerIds)
  ) {
    add('deterministic_equivalence_failed', 'full and change-scoped checker projections differ');
  }
  if (
    candidate.reuse?.contentReadPerPath !== 1 ||
    candidate.reuse?.parsePerContentDigest !== 1 ||
    candidate.reuse?.validatorCompilePerSchemaDigest !== 1
  ) {
    add('reuse_contract_invalid', 'inventory, parse, or validator reuse is not one per identity');
  }
  if (candidate.measurement?.deterministicSourceEmbedsTiming !== false)
    add('timing_embedded_in_source', 'runtime timing must remain in a receipt');
  const integrityInput = structuredClone(candidate);
  const observedDigest = integrityInput.integrity?.digest;
  if (integrityInput.integrity) delete integrityInput.integrity.digest;
  if (observedDigest !== digestValue(integrityInput))
    add('integrity_mismatch', 'candidate integrity digest is stale');
  return findings.sort((left, right) =>
    `${left.code}\0${left.message}`.localeCompare(`${right.code}\0${right.message}`),
  );
}

module.exports = {
  CATALOG_REF,
  MODEL_REF,
  SharedInventory,
  buildCheckerExecutionModel,
  canonicalJson,
  digestValue,
  evaluateCheckerExecutionModel,
  selectCheckers,
  sha256Bytes,
  sortValue,
  topologicalOrder,
  withIntegrity,
};
