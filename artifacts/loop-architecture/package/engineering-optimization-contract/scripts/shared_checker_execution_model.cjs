#!/usr/bin/env node
'use strict';

const childProcess = require('node:child_process');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const CATALOG_REF =
  'artifacts/loop-architecture/package/engineering-optimization-contract/vocabularies/checker-execution-source-catalog.json';
const MODEL_REF =
  'artifacts/loop-architecture/package/engineering-optimization-contract/examples/checker-execution-model.phase-55.example.json';
const REPOSITORY_NODE_SELECTOR_REF = '.nvmrc';
const REPOSITORY_NODE_ENGINE_REF = 'package.json';
const REPOSITORY_NODE_ENGINE_POINTER = '/engines/node';
const DEFAULT_REPO_ROOT = path.resolve(__dirname, '../../../../..');
const REQUIRED_CHECKER_GENERATION_SOURCES = [
  'artifacts/loop-architecture/package/engineering-optimization-contract/scripts/generate_checker_execution_model.cjs',
  'artifacts/loop-architecture/package/engineering-optimization-contract/scripts/shared_checker_execution_model.cjs',
];
const REQUIRED_NESTED_GENERATION_SOURCES = [
  'artifacts/loop-architecture/package/tool-adapter-contract/scripts/generate_engineering_operation_binding.cjs',
];
const REQUIRED_CACHE_KEYS = [
  'catalog_digest',
  'config_digest',
  'owner_rule_digest',
  'schema_digest',
  'semantic_domain_route_digest',
  'source_digest',
  'tool_runtime_digest',
];
const REQUIRED_CACHE_EXCLUSIONS = [
  'acknowledgement',
  'current_authority',
  'effect_outcome',
  'installed_capability',
  'readback',
  'settlement',
  'worktree_ownership',
];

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

function assertPortableRepositoryRef(ref, expectedRef, label) {
  if (
    ref !== expectedRef ||
    path.isAbsolute(ref) ||
    ref.includes('\\') ||
    ref.split('/').includes('..')
  ) {
    throw new Error(`repository_runtime_input_ref_invalid:${label}`);
  }
}

function parseVersion(version, label) {
  const match = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.exec(version);
  if (!match) throw new Error(`repository_node_${label}_invalid`);
  return match.slice(1).map(Number);
}

function compareVersions(left, right) {
  for (let index = 0; index < 3; index += 1) {
    if (left[index] !== right[index]) return left[index] < right[index] ? -1 : 1;
  }
  return 0;
}

function parseBoundedNodeEngineRange(engineRange) {
  const match =
    /^>=(0|[1-9]\d*)\.(0|[1-9]\d*)(?:\.(0|[1-9]\d*))? <(0|[1-9]\d*)(?:\.(0|[1-9]\d*))?(?:\.(0|[1-9]\d*))?$/.exec(
      engineRange,
    );
  if (!match) throw new Error('repository_node_engine_range_invalid');
  const lower = [Number(match[1]), Number(match[2]), Number(match[3] || 0)];
  const upper = [Number(match[4]), Number(match[5] || 0), Number(match[6] || 0)];
  if (compareVersions(lower, upper) >= 0) {
    throw new Error('repository_node_engine_range_invalid');
  }
  return { lower, upper };
}

function resolveRepositoryRuntimeBundle(selectorBytes, packageManifestBytes, options = {}) {
  const selectorRef = options.selectorRef || REPOSITORY_NODE_SELECTOR_REF;
  const engineRef = options.engineRef || REPOSITORY_NODE_ENGINE_REF;
  const enginePointer = options.enginePointer || REPOSITORY_NODE_ENGINE_POINTER;
  assertPortableRepositoryRef(selectorRef, REPOSITORY_NODE_SELECTOR_REF, 'selector');
  assertPortableRepositoryRef(engineRef, REPOSITORY_NODE_ENGINE_REF, 'engine');
  if (enginePointer !== REPOSITORY_NODE_ENGINE_POINTER) {
    throw new Error('repository_runtime_engine_pointer_invalid');
  }
  const selectorBuffer = Buffer.from(selectorBytes);
  const packageBuffer = Buffer.from(packageManifestBytes);
  const selectorText = selectorBuffer.toString('utf8');
  const selectorMatch = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)\n?$/.exec(selectorText);
  if (!selectorMatch) throw new Error('repository_node_selector_invalid');
  const selectedVersion = selectorMatch.slice(1).join('.');
  const selected = parseVersion(selectedVersion, 'selector');
  let packageManifest;
  try {
    packageManifest = JSON.parse(packageBuffer.toString('utf8'));
  } catch (error) {
    throw new Error(`repository_node_package_manifest_invalid:${error.message}`);
  }
  const engineRange = packageManifest?.engines?.node;
  if (typeof engineRange !== 'string') throw new Error('repository_node_engine_range_invalid');
  const range = parseBoundedNodeEngineRange(engineRange);
  if (compareVersions(selected, range.lower) < 0 || compareVersions(selected, range.upper) >= 0) {
    throw new Error('repository_node_selector_engine_mismatch');
  }
  const projection = {
    selectedVersion,
    engineRange,
    inputs: {
      selector: {
        ref: selectorRef,
        digest: sha256Bytes(selectorBuffer),
        value: selectedVersion,
      },
      engine: {
        ref: engineRef,
        digest: sha256Bytes(packageBuffer),
        jsonPointer: enginePointer,
        value: engineRange,
      },
    },
    executablePathStored: false,
  };
  return {
    repositoryRuntime: { ...projection, identityDigest: digestValue(projection) },
    selectorBytes: selectorBuffer,
    packageManifestBytes: packageBuffer,
    packageManifest,
  };
}

function resolveRepositoryRuntime(selectorBytes, packageManifestBytes, options = {}) {
  return resolveRepositoryRuntimeBundle(selectorBytes, packageManifestBytes, options)
    .repositoryRuntime;
}

const repositoryRuntimeByRoot = new Map();

function readRepositoryRuntime(repoRoot) {
  const normalizedRoot = path.resolve(repoRoot);
  if (!repositoryRuntimeByRoot.has(normalizedRoot)) {
    const selectorPath = path.resolve(normalizedRoot, REPOSITORY_NODE_SELECTOR_REF);
    const enginePath = path.resolve(normalizedRoot, REPOSITORY_NODE_ENGINE_REF);
    if (
      path.dirname(selectorPath) !== normalizedRoot ||
      path.dirname(enginePath) !== normalizedRoot
    ) {
      throw new Error('repository_runtime_input_outside_root');
    }
    repositoryRuntimeByRoot.set(
      normalizedRoot,
      resolveRepositoryRuntimeBundle(fs.readFileSync(selectorPath), fs.readFileSync(enginePath)),
    );
  }
  return repositoryRuntimeByRoot.get(normalizedRoot).repositoryRuntime;
}

function primeRepositoryRuntimeInventory(repoRoot, inventory) {
  const bundle = repositoryRuntimeByRoot.get(path.resolve(repoRoot));
  if (!bundle) throw new Error('repository_runtime_not_resolved');
  for (const [ref, bytes, digest] of [
    [
      REPOSITORY_NODE_SELECTOR_REF,
      bundle.selectorBytes,
      bundle.repositoryRuntime.inputs.selector.digest,
    ],
    [
      REPOSITORY_NODE_ENGINE_REF,
      bundle.packageManifestBytes,
      bundle.repositoryRuntime.inputs.engine.digest,
    ],
  ]) {
    if (!inventory.bytesByPath.has(ref)) {
      inventory.bytesByPath.set(ref, bytes);
      inventory.counts.reads += 1;
      inventory.counts.bytes += bytes.byteLength;
    }
    if (!inventory.digestByPath.has(ref)) {
      inventory.digestByPath.set(ref, digest);
      inventory.counts.hashes += 1;
    }
  }
  const packageDigest = bundle.repositoryRuntime.inputs.engine.digest;
  if (!inventory.parsedByDigest.has(packageDigest)) {
    inventory.parsedByDigest.set(packageDigest, bundle.packageManifest);
    inventory.counts.parses += 1;
  }
}

function assertRepositoryNodeRuntime(repositoryRuntime, actualVersion = process.versions.node) {
  if (actualVersion !== repositoryRuntime.selectedVersion) {
    throw new Error('repository_node_runtime_mismatch');
  }
  return repositoryRuntime;
}

const ACTIVE_REPOSITORY_RUNTIME = assertRepositoryNodeRuntime(
  readRepositoryRuntime(DEFAULT_REPO_ROOT),
);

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

function compareFinding(left, right) {
  return `${left.checkerId}\0${left.code}\0${left.path}\0${left.message}`.localeCompare(
    `${right.checkerId}\0${right.code}\0${right.path}\0${right.message}`,
  );
}

function sanitizeMessage(value, repoRoot) {
  return String(value || '')
    .replaceAll(repoRoot, '<repo-root>')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 500);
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

function selectCheckers(catalog, changedPaths, inventorySources = catalog.inventorySources) {
  const changedDomains = new Set();
  for (const changedPath of changedPaths) {
    const source = inventorySources.find(entry => entry.path === changedPath);
    if (!source) throw new Error(`unknown changed path route ${changedPath}`);
    for (const semanticDomain of source.semanticDomains) changedDomains.add(semanticDomain);
  }
  const byId = new Map(catalog.checkers.map(checker => [checker.id, checker]));
  const selected = new Set();
  for (const semanticDomain of [...changedDomains].sort()) {
    const route = catalog.semanticDomainRoutes.find(
      entry => entry.semanticDomain === semanticDomain,
    );
    if (!route) throw new Error(`unknown semantic domain route ${semanticDomain}`);
    for (const checkerId of route.checkerIds) {
      if (!byId.has(checkerId)) throw new Error(`unknown routed checker ${checkerId}`);
      selected.add(checkerId);
    }
  }
  function addDependencies(id) {
    const checker = byId.get(id);
    if (!checker) throw new Error(`unknown checker dependency ${id}`);
    for (const dependency of checker.dependencies) {
      selected.add(dependency);
      addDependencies(dependency);
    }
  }
  for (const id of [...selected]) addDependencies(id);
  return topologicalOrder(catalog.checkers).filter(id => selected.has(id));
}

function resolveInventorySources(catalog, inventory) {
  const directPaths = new Set(catalog.inventorySources.map(source => source.path));
  for (const requiredPath of REQUIRED_CHECKER_GENERATION_SOURCES) {
    if (!directPaths.has(requiredPath)) {
      throw new Error(`required_generation_source_missing:${requiredPath}`);
    }
  }

  const sources = catalog.inventorySources.map(source => ({
    path: source.path,
    semanticDomains: [...source.semanticDomains],
  }));
  for (const sourceCatalog of catalog.inventorySources) {
    const requiredRoles = sourceCatalog.includeRepositorySourceRoles || [];
    if (requiredRoles.length === 0) continue;
    const nestedCatalog = inventory.parseJson(sourceCatalog.path);
    for (const role of requiredRoles) {
      const matches = (nestedCatalog.repositorySources || []).filter(entry => entry.role === role);
      if (matches.length !== 1) {
        throw new Error(`required_generation_source_role_invalid:${sourceCatalog.path}:${role}`);
      }
      sources.push({
        path: matches[0].path,
        semanticDomains: [...sourceCatalog.semanticDomains],
      });
    }
  }

  const paths = sources.map(source => source.path);
  if (new Set(paths).size !== paths.length) {
    throw new Error('inventory_source_path_duplicate');
  }
  const nestedPaths = new Set(
    sources.filter(source => !directPaths.has(source.path)).map(source => source.path),
  );
  for (const requiredPath of REQUIRED_NESTED_GENERATION_SOURCES) {
    if (!nestedPaths.has(requiredPath)) {
      throw new Error(`required_nested_generation_source_missing:${requiredPath}`);
    }
  }
  return sources;
}

function bindRefs(inventory, refs) {
  return [...refs].sort().map(ref => ({ ref, digest: inventory.digest(ref) }));
}

function canonicalSemanticDomainRoutes(catalog) {
  return [...catalog.semanticDomainRoutes]
    .map(route => ({
      semanticDomain: route.semanticDomain,
      checkerIds: [...route.checkerIds].sort(),
    }))
    .sort((left, right) => left.semanticDomain.localeCompare(right.semanticDomain));
}

function observeRuntime(repoRoot, runtime) {
  const executable = runtime === 'node' ? process.execPath : runtime;
  const result = childProcess.spawnSync(executable, ['--version'], {
    cwd: repoRoot,
    encoding: 'utf8',
    timeout: 10_000,
  });
  const version = sanitizeMessage(`${result.stdout || ''} ${result.stderr || ''}`, repoRoot);
  if (result.error || result.status !== 0 || !version) {
    return {
      runtime,
      status: 'unavailable',
      versionDigest: digestValue({ runtime, unavailable: true }),
    };
  }
  return { runtime, status: 'verified', versionDigest: digestValue({ runtime, version }) };
}

function buildCheckerBindings(
  repoRoot,
  catalog,
  inventory,
  cacheCatalogDigests,
  repositoryRuntime,
) {
  return [...catalog.checkers]
    .sort((left, right) => left.id.localeCompare(right.id))
    .map(checker => {
      const runtime =
        checker.runtime === 'node'
          ? {
              runtime: 'node',
              status: 'verified',
              versionDigest: repositoryRuntime.identityDigest,
            }
          : observeRuntime(repoRoot, checker.runtime);
      const implementation = {
        ref: checker.implementationRef,
        digest: inventory.digest(checker.implementationRef),
      };
      const ownerRule = { ref: checker.ownerRef, digest: inventory.digest(checker.ownerRef) };
      const schemaBindings = bindRefs(inventory, checker.schemaRefs);
      const configBindings = bindRefs(inventory, checker.configRefs);
      const inputBindings = bindRefs(inventory, checker.inputRefs);
      const cacheKeyInputs = {
        catalog_digest: cacheCatalogDigests.catalogDigest,
        tool_runtime_digest: runtime.versionDigest,
        schema_digest: digestValue(schemaBindings),
        semantic_domain_route_digest: cacheCatalogDigests.semanticDomainRouteDigest,
        source_digest: digestValue([implementation, ...inputBindings]),
        config_digest: digestValue(configBindings),
        owner_rule_digest: ownerRule.digest,
      };
      return {
        id: checker.id,
        ownerRule,
        implementation,
        runtime,
        arguments: [...checker.arguments],
        schemaBindings,
        configBindings,
        inputBindings,
        dependencies: [...checker.dependencies].sort(),
        outputRoot: checker.outputRoot,
        readOnly: checker.readOnly,
        cacheKeyInputs,
        cacheKey: digestValue(cacheKeyInputs),
      };
    });
}

function normalizeOutputFindings(checkerId, parsed, repoRoot) {
  if (!parsed || !Array.isArray(parsed.findings)) return [];
  return parsed.findings
    .map(item => ({
      checkerId,
      code: String(item.code || item.id || item.severity || 'finding'),
      path: String(item.path || item.pointer || '$'),
      message: sanitizeMessage(item.message || item.reason || canonicalJson(item), repoRoot),
    }))
    .sort(compareFinding);
}

function executionFailure(checkerId, code, message, repoRoot) {
  return {
    checkerId,
    code,
    path: '$',
    message: sanitizeMessage(message, repoRoot) || code,
  };
}

function executeChecker(repoRoot, binding, dependencyResults, runner = childProcess.spawnSync) {
  const dependencyFailure = binding.dependencies.find(
    dependency => dependencyResults.get(dependency)?.status !== 'passed',
  );
  if (dependencyFailure) {
    const normalizedFindings = [
      executionFailure(
        binding.id,
        'checker_dependency_failed',
        `dependency ${dependencyFailure} did not pass`,
        repoRoot,
      ),
    ];
    return executionReceipt(binding, 'failed', 1, null, '', '', normalizedFindings);
  }
  const implementationPath = path.join(repoRoot, binding.implementation.ref);
  if (!fs.existsSync(implementationPath)) {
    const normalizedFindings = [
      executionFailure(
        binding.id,
        'checker_executable_missing',
        binding.implementation.ref,
        repoRoot,
      ),
    ];
    return executionReceipt(binding, 'unavailable', 1, null, '', '', normalizedFindings);
  }
  if (binding.runtime.status !== 'verified') {
    const normalizedFindings = [
      executionFailure(
        binding.id,
        'checker_runtime_unavailable',
        binding.runtime.runtime,
        repoRoot,
      ),
    ];
    return executionReceipt(binding, 'unavailable', 1, null, '', '', normalizedFindings);
  }
  const executable =
    binding.runtime.runtime === 'node' ? process.execPath : binding.runtime.runtime;
  const result = runner(executable, [binding.implementation.ref, ...binding.arguments], {
    cwd: repoRoot,
    encoding: 'utf8',
    timeout: 120_000,
    maxBuffer: 8 * 1024 * 1024,
  });
  const stdout = result?.stdout || '';
  const stderr = result?.stderr || '';
  let parsed = null;
  try {
    parsed = JSON.parse(stdout);
  } catch {}
  const normalizedFindings = normalizeOutputFindings(binding.id, parsed, repoRoot);
  if (result?.error || result?.status !== 0 || result?.signal) {
    normalizedFindings.push(
      executionFailure(
        binding.id,
        result?.error?.code === 'ENOENT'
          ? 'checker_executable_missing'
          : 'checker_execution_failure',
        result?.error?.message || stderr || stdout || `exit ${result?.status}`,
        repoRoot,
      ),
    );
  }
  normalizedFindings.sort(compareFinding);
  const status = result?.error ? 'unavailable' : result?.status === 0 ? 'passed' : 'failed';
  return executionReceipt(
    binding,
    status,
    Number.isInteger(result?.status) ? result.status : 1,
    result?.signal || null,
    stdout,
    stderr,
    normalizedFindings,
  );
}

function executionReceipt(binding, status, exitCode, signal, stdout, stderr, normalizedFindings) {
  return {
    checkerId: binding.id,
    status,
    exitCode,
    signal,
    stdoutDigest: sha256Bytes(Buffer.from(stdout)),
    stderrDigest: sha256Bytes(Buffer.from(stderr)),
    normalizedFindings,
    normalizedFindingDigest: digestValue(normalizedFindings),
    bindingDigest: digestValue(binding),
    cache: {
      key: binding.cacheKey,
      status: 'bypassed_fresh_execution',
      invalidationVerified: true,
    },
  };
}

function executeDag(repoRoot, catalog, checkerIds, bindings, options = {}) {
  const bindingById = new Map(bindings.map(binding => [binding.id, binding]));
  const resultById = new Map();
  const results = [];
  for (const checkerId of checkerIds) {
    const binding = bindingById.get(checkerId);
    if (!binding) {
      const normalizedFindings = [
        executionFailure(checkerId, 'unknown_checker', checkerId, repoRoot),
      ];
      results.push({
        checkerId,
        status: 'unavailable',
        exitCode: 1,
        signal: null,
        stdoutDigest: sha256Bytes(Buffer.alloc(0)),
        stderrDigest: sha256Bytes(Buffer.alloc(0)),
        normalizedFindings,
        normalizedFindingDigest: digestValue(normalizedFindings),
        bindingDigest: digestValue(null),
        cache: {
          key: digestValue(null),
          status: 'bypassed_fresh_execution',
          invalidationVerified: true,
        },
      });
      continue;
    }
    const result = executeChecker(repoRoot, binding, resultById, options.runner);
    resultById.set(checkerId, result);
    results.push(result);
  }
  const normalizedFindings = results
    .flatMap(result => result.normalizedFindings)
    .sort(compareFinding);
  const exitCode = results.every(result => result.status === 'passed' && result.exitCode === 0)
    ? 0
    : 1;
  const execution = {
    checkerIds: [...checkerIds],
    results,
    normalizedFindings,
    normalizedFindingDigest: digestValue(normalizedFindings),
    exitCode,
  };
  execution.executionDigest = digestValue(execution);
  return execution;
}

function deterministicCheckerResults(execution) {
  return (execution?.results || []).map(result => ({
    checkerId: result.checkerId,
    status: result.status,
    exitCode: result.exitCode,
    signal: result.signal,
    normalizedFindingDigest: result.normalizedFindingDigest,
    bindingDigest: result.bindingDigest,
    cacheKey: result.cache?.key,
  }));
}

function executionEquivalence(fullExecution, changeScopedExecution) {
  const fullCheckerIds = [...(fullExecution?.checkerIds || [])];
  const changeScopedCheckerIds = [...(changeScopedExecution?.checkerIds || [])];
  const fullPerCheckerResultDigest = digestValue(deterministicCheckerResults(fullExecution));
  const changeScopedPerCheckerResultDigest = digestValue(
    deterministicCheckerResults(changeScopedExecution),
  );
  const selectedClosureStatus =
    canonicalJson(fullCheckerIds) === canonicalJson(changeScopedCheckerIds)
      ? 'matching'
      : 'mismatched';
  const findingStatus =
    fullExecution?.normalizedFindingDigest === changeScopedExecution?.normalizedFindingDigest
      ? 'matching'
      : 'mismatched';
  const perCheckerResultStatus =
    fullPerCheckerResultDigest === changeScopedPerCheckerResultDigest ? 'matching' : 'mismatched';
  const exitStatus =
    fullExecution?.exitCode === changeScopedExecution?.exitCode ? 'matching' : 'mismatched';
  return {
    fullCheckerIds,
    changeScopedCheckerIds,
    selectedClosureStatus,
    fullNormalizedFindingDigest: fullExecution?.normalizedFindingDigest,
    changeScopedNormalizedFindingDigest: changeScopedExecution?.normalizedFindingDigest,
    findingStatus,
    fullPerCheckerResultDigest,
    changeScopedPerCheckerResultDigest,
    perCheckerResultStatus,
    fullExitCode: fullExecution?.exitCode,
    changeScopedExitCode: changeScopedExecution?.exitCode,
    exitStatus,
    equivalent:
      selectedClosureStatus === 'matching' &&
      findingStatus === 'matching' &&
      perCheckerResultStatus === 'matching' &&
      exitStatus === 'matching',
  };
}

function buildCheckerExecutionModel(repoRoot, options = {}) {
  const repositoryRuntime = assertRepositoryNodeRuntime(
    options.repositoryRuntime || readRepositoryRuntime(repoRoot),
  );
  const inventory = options.inventory || new SharedInventory(repoRoot);
  if (!options.repositoryRuntime) primeRepositoryRuntimeInventory(repoRoot, inventory);
  const catalog = options.catalog || inventory.parseJson(CATALOG_REF);
  const catalogDigest = options.catalog ? digestValue(catalog) : inventory.digest(CATALOG_REF);
  const cacheCatalogDigests = {
    catalogDigest: digestValue(catalog),
    semanticDomainRouteDigest: digestValue(canonicalSemanticDomainRoutes(catalog)),
  };
  const inventorySources = resolveInventorySources(catalog, inventory);
  const entries = [...inventorySources]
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
  const changeScoped = selectCheckers(catalog, options.changedPaths || allPaths, inventorySources);
  const edges = catalog.checkers
    .flatMap(checker =>
      checker.dependencies.map(dependency => ({ from: dependency, to: checker.id })),
    )
    .sort((left, right) => `${left.from}\0${left.to}`.localeCompare(`${right.from}\0${right.to}`));
  const checkerBindings = buildCheckerBindings(
    repoRoot,
    catalog,
    inventory,
    cacheCatalogDigests,
    repositoryRuntime,
  );
  const fullExecution = executeDag(repoRoot, catalog, order, checkerBindings, options);
  const changeScopedExecution = executeDag(
    repoRoot,
    catalog,
    changeScoped,
    checkerBindings,
    options,
  );
  const equivalence = executionEquivalence(fullExecution, changeScopedExecution);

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
        semanticDomainRoutes: canonicalSemanticDomainRoutes(catalog),
        nodes: order,
        edges,
        checkerBindings,
        acyclic: true,
        deterministicOrder: order,
      },
      boundedParallelism: {
        maximumWorkers: catalog.boundedParallelism.maximumWorkers,
        observedMaximumConcurrency: 1,
        isolation: 'one-read-only-process-per-checker/v1',
        readOnlyOnly: catalog.checkers.every(checker => checker.readOnly),
        outputRootsIndependent:
          new Set(catalog.checkers.map(checker => checker.outputRoot)).size ===
          catalog.checkers.length,
        conflictRule: catalog.boundedParallelism.conflictRule,
        findingOrder: catalog.boundedParallelism.findingOrder,
      },
      cache: {
        keyDimensions: [...catalog.cacheKeyDimensions].sort(),
        exclusions: [...catalog.cacheExclusions].sort(),
        policy: 'fresh-execution-no-result-cache/v1',
        staleOrMissingForcesExecution: true,
      },
      execution: {
        mode: 'bounded-process-dag/v1',
        full: fullExecution,
        changeScoped: changeScopedExecution,
      },
      equivalence,
      qualification: {
        status:
          fullExecution.exitCode === 0 &&
          changeScopedExecution.exitCode === 0 &&
          equivalence.equivalent
            ? 'qualified_report_only'
            : 'not_qualified',
        authorityEffect: 'none',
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
  const repositoryRuntime = assertRepositoryNodeRuntime(readRepositoryRuntime(repoRoot));
  if (candidate.schemaVersion !== 'checker-execution-model/v1')
    add('schema_version_invalid', 'unexpected schemaVersion');
  if (candidate.authorityEffect !== 'none')
    add('authority_effect_widened', 'authorityEffect must remain none');
  if (candidate.catalogRef !== CATALOG_REF) add('catalog_ref_mismatch', 'catalog ref is not exact');
  const actualCatalogDigest = sha256Bytes(fs.readFileSync(path.join(repoRoot, CATALOG_REF)));
  if (candidate.catalogDigest === `sha256:${'0'.repeat(64)}`)
    add('catalog_digest_zero', 'catalog digest cannot be zero');
  if (candidate.catalogDigest !== actualCatalogDigest)
    add('catalog_digest_mismatch', 'catalog digest does not match current bytes');
  if (!candidate.inventory?.immutable) add('inventory_mutable', 'inventory must be immutable');
  if (!candidate.dag?.changedPathToDomainToChecker || !candidate.dag?.semanticDomainRoutes?.length)
    add('semantic_domain_route_missing', 'changed paths must route through semantic domains');
  const catalog = JSON.parse(fs.readFileSync(path.join(repoRoot, CATALOG_REF), 'utf8'));
  const expectedCacheCatalogDigest = digestValue(catalog);
  const expectedSemanticDomainRouteDigest = digestValue(canonicalSemanticDomainRoutes(catalog));
  const knownCheckerIds = new Set(catalog.checkers.map(checker => checker.id));
  const knownDomains = new Set(catalog.semanticDomainRoutes.map(route => route.semanticDomain));
  const expectedRoutes = canonicalSemanticDomainRoutes(catalog);
  if (canonicalJson(candidate.dag?.semanticDomainRoutes || []) !== canonicalJson(expectedRoutes))
    add('semantic_domain_route_mismatch', 'semantic-domain routes differ from the catalog');
  for (const route of candidate.dag?.semanticDomainRoutes || []) {
    if (!knownDomains.has(route.semanticDomain))
      add('unknown_semantic_domain_route', route.semanticDomain);
    for (const checkerId of route.checkerIds || [])
      if (!knownCheckerIds.has(checkerId)) add('unknown_routed_checker', checkerId);
  }
  for (const node of candidate.dag?.nodes || [])
    if (!knownCheckerIds.has(node)) add('unknown_checker', node);
  try {
    const expectedOrder = topologicalOrder(catalog.checkers);
    if (
      canonicalJson(candidate.dag?.nodes || []) !== canonicalJson(expectedOrder) ||
      canonicalJson(candidate.dag?.deterministicOrder || []) !== canonicalJson(expectedOrder)
    )
      add('checker_order_mismatch', 'DAG nodes and deterministic order differ from the catalog');
  } catch (error) {
    add('checker_dependency_invalid', sanitizeMessage(error.message, repoRoot));
  }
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
  if (JSON.stringify(candidate.cache?.keyDimensions || []) !== JSON.stringify(REQUIRED_CACHE_KEYS))
    add('cache_key_incomplete', 'cache key dimensions are not exact');
  const exclusions = new Set(candidate.cache?.exclusions || []);
  for (const required of REQUIRED_CACHE_EXCLUSIONS)
    if (!exclusions.has(required)) add('unsafe_cache_exclusion_missing', required);
  if (
    !candidate.cache?.staleOrMissingForcesExecution ||
    candidate.cache?.policy !== 'fresh-execution-no-result-cache/v1'
  )
    add('stale_cache_not_invalidated', 'stale or missing inputs must force fresh execution');
  if (
    candidate.boundedParallelism?.maximumWorkers > 4 ||
    candidate.boundedParallelism?.observedMaximumConcurrency >
      candidate.boundedParallelism?.maximumWorkers ||
    !candidate.boundedParallelism?.readOnlyOnly ||
    !candidate.boundedParallelism?.outputRootsIndependent
  )
    add('parallelism_unbounded', 'execution must be bounded, read-only, and output-independent');
  for (const binding of candidate.dag?.checkerBindings || []) {
    for (const dependency of binding.dependencies || []) {
      if (!knownCheckerIds.has(dependency))
        add('checker_dependency_unknown', `${binding.id}:${dependency}`);
      if (dependency === binding.id) add('checker_dependency_self', binding.id);
    }
    if (!fs.existsSync(path.join(repoRoot, binding.implementation?.ref || '')))
      add('checker_executable_missing', binding.id || 'unknown');
    for (const [group, staleCode] of [
      ['ownerRule', 'checker_owner_rule_stale'],
      ['implementation', 'checker_implementation_stale'],
      ['schemaBindings', 'checker_schema_stale'],
      ['configBindings', 'checker_config_stale'],
      ['inputBindings', 'checker_input_stale'],
    ]) {
      const items = Array.isArray(binding[group]) ? binding[group] : [binding[group]];
      for (const item of items.filter(Boolean)) {
        const absolute = path.join(repoRoot, item.ref);
        if (!fs.existsSync(absolute)) add('checker_input_missing', `${binding.id}:${item.ref}`);
        else if (sha256Bytes(fs.readFileSync(absolute)) !== item.digest)
          add(staleCode, `${binding.id}:${item.ref}`);
      }
    }
    if (binding.cacheKeyInputs?.catalog_digest !== expectedCacheCatalogDigest)
      add('checker_catalog_digest_stale', binding.id);
    if (binding.cacheKeyInputs?.semantic_domain_route_digest !== expectedSemanticDomainRouteDigest)
      add('checker_semantic_domain_route_stale', binding.id);
    if (
      binding.runtime?.runtime === 'node' &&
      (binding.runtime.versionDigest !== repositoryRuntime.identityDigest ||
        binding.cacheKeyInputs?.tool_runtime_digest !== repositoryRuntime.identityDigest)
    )
      add('checker_repository_runtime_digest_stale', binding.id);
    if (
      binding.runtime?.runtime !== 'node' &&
      binding.cacheKeyInputs?.tool_runtime_digest === repositoryRuntime.identityDigest
    )
      add('checker_non_node_runtime_identity_collapsed', binding.id);
    if (binding.cacheKey !== digestValue(binding.cacheKeyInputs))
      add('checker_cache_key_stale', binding.id);
  }
  const dependencyEdges = (candidate.dag?.checkerBindings || [])
    .flatMap(binding =>
      (binding.dependencies || []).map(dependency => ({ from: dependency, to: binding.id })),
    )
    .sort((left, right) => `${left.from}\0${left.to}`.localeCompare(`${right.from}\0${right.to}`));
  if (canonicalJson(dependencyEdges) !== canonicalJson(candidate.dag?.edges || []))
    add('checker_dependency_edge_mismatch', 'DAG edges do not match checker dependencies');
  for (const executionName of ['full', 'changeScoped']) {
    const execution = candidate.execution?.[executionName];
    if (
      JSON.stringify(execution?.checkerIds || []) !==
      JSON.stringify((execution?.results || []).map(result => result.checkerId))
    )
      add('checker_execution_coverage_mismatch', executionName);
    for (const result of execution?.results || []) {
      if (result.normalizedFindingDigest !== digestValue(result.normalizedFindings || []))
        add('execution_finding_digest_mismatch', `${executionName}:${result.checkerId}`);
      if (
        result.cache?.status !== 'bypassed_fresh_execution' ||
        result.cache?.invalidationVerified !== true
      )
        add('execution_cache_reused', `${executionName}:${result.checkerId}`);
      if (result.status !== 'passed' || result.exitCode !== 0)
        add('checker_execution_failed', `${executionName}:${result.checkerId}`);
    }
    if (execution?.normalizedFindingDigest !== digestValue(execution?.normalizedFindings || []))
      add('execution_finding_digest_mismatch', executionName);
    const executionInput = structuredClone(execution || {});
    const observedExecutionDigest = executionInput.executionDigest;
    delete executionInput.executionDigest;
    if (observedExecutionDigest !== digestValue(executionInput))
      add('execution_digest_mismatch', executionName);
  }
  const observedEquivalence = executionEquivalence(
    candidate.execution?.full,
    candidate.execution?.changeScoped,
  );
  if (
    !observedEquivalence.equivalent ||
    canonicalJson(candidate.equivalence) !== canonicalJson(observedEquivalence)
  )
    add('deterministic_equivalence_failed', 'actual full and change-scoped results differ');
  const expectedQualification =
    candidate.execution?.full?.exitCode === 0 &&
    candidate.execution?.changeScoped?.exitCode === 0 &&
    observedEquivalence.equivalent
      ? 'qualified_report_only'
      : 'not_qualified';
  if (candidate.qualification?.status !== expectedQualification)
    add('checker_execution_not_qualified', 'execution cannot qualify');
  if (
    candidate.reuse?.contentReadPerPath !== 1 ||
    candidate.reuse?.parsePerContentDigest !== 1 ||
    candidate.reuse?.validatorCompilePerSchemaDigest !== 1
  )
    add('reuse_contract_invalid', 'inventory, parse, or validator reuse is not one per identity');
  if (candidate.measurement?.deterministicSourceEmbedsTiming !== false)
    add('timing_embedded_in_source', 'runtime timing must remain in a receipt');

  try {
    const expected = buildCheckerExecutionModel(repoRoot).model;
    if (
      canonicalJson(candidate.dag?.checkerBindings) !== canonicalJson(expected.dag.checkerBindings)
    )
      add(
        'checker_binding_mismatch',
        'checker implementation/config/schema/input binding is stale',
      );
    if (canonicalJson(candidate.inventory) !== canonicalJson(expected.inventory))
      add('inventory_identity_mismatch', 'serialized source inventory is stale or incomplete');
    if (canonicalJson(candidate.execution) !== canonicalJson(expected.execution))
      add('actual_execution_mismatch', 'recorded execution does not match fresh checker results');
  } catch (error) {
    add('checker_execution_failed', sanitizeMessage(error.message, repoRoot));
  }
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
  ACTIVE_REPOSITORY_RUNTIME,
  CATALOG_REF,
  MODEL_REF,
  REPOSITORY_NODE_ENGINE_POINTER,
  REPOSITORY_NODE_ENGINE_REF,
  REPOSITORY_NODE_SELECTOR_REF,
  REQUIRED_CHECKER_GENERATION_SOURCES,
  REQUIRED_NESTED_GENERATION_SOURCES,
  REQUIRED_CACHE_EXCLUSIONS,
  REQUIRED_CACHE_KEYS,
  SharedInventory,
  assertRepositoryNodeRuntime,
  buildCheckerExecutionModel,
  canonicalSemanticDomainRoutes,
  canonicalJson,
  digestValue,
  evaluateCheckerExecutionModel,
  executeDag,
  executionEquivalence,
  readRepositoryRuntime,
  resolveRepositoryRuntime,
  resolveInventorySources,
  selectCheckers,
  sha256Bytes,
  sortValue,
  topologicalOrder,
  withIntegrity,
};
