#!/usr/bin/env node
'use strict';

const crypto = require('node:crypto');
const childProcess = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const Ajv2020 = require('ajv/dist/2020').default;

const PACKAGE = path.resolve(__dirname, '..');
const REPOSITORY_ROOT = path.resolve(PACKAGE, '../../../..');
const BASELINE_IR_PATH = path.join(
  PACKAGE,
  'examples/artifact-architecture-domain-semantic-ir.example.json',
);
const CHECKER_PATH = __filename;
const SCHEMA_PATH = path.join(PACKAGE, 'schemas/architecture-domain-semantic-ir.schema.json');
const CHECKER_REF =
  'artifacts/loop-architecture/package/architecture-domain-research-contract/scripts/check_architecture_domain_semantic_ir.cjs';
const SCHEMA_REF =
  'artifacts/loop-architecture/package/architecture-domain-research-contract/schemas/architecture-domain-semantic-ir.schema.json';
const FORMATTER_PATH = path.join(REPOSITORY_ROOT, 'config/formatting/run-prettier.mjs');
const SCHEMA = JSON.parse(
  fs.readFileSync(path.join(PACKAGE, 'schemas/architecture-domain-semantic-ir.schema.json')),
);
const CATALOG = JSON.parse(
  fs.readFileSync(path.join(PACKAGE, 'vocabularies/architecture-domain-catalog.json')),
);
const VALIDATE_SCHEMA = new Ajv2020({
  allErrors: true,
  strict: false,
  validateFormats: false,
}).compile(SCHEMA);

const EXPECTED_COMMIT = '7c2f509c844252f4850586c9d383ced76cf8617c';
const EXPECTED_TREE = 'd0f3fafe429ae3a6abc9503127f689d89f192637';
const EXPECTED_PHASE_00_DIGEST =
  'sha256:fd6307d533ce88e4a276f06eff3878faacf24a374b3e1ad135f387beacedfcdf';
const EXPECTED_RULE_SET_DIGEST =
  'sha256:ff9fd11538055d6f09d9a671600bc8adfbdbb87ace9227d1e5fb6da5bf7024ab';
const EXPECTED_EDGE_SET_DIGEST =
  'sha256:258d22eb01ff7d38ceb7bacec81ceefe0eba1a5e731a4dbe1036948c0baddb63';
const EXPECTED_PHASE_00_INVENTORY_DIGEST =
  'sha256:b634dc175bd91600ef755a3b9e7738ffd903f0f8eb7bf43cc4c0a1684196099d';
const EXPECTED_PHASE_05_AUTHORIZATION_DIGEST =
  'sha256:e0f2aaaa1ed7a39d2445a40ce3a142cb82d40f37d99fd60c08124318104b3fa0';
const EXPECTED_PHASE_05_REASSESSMENT_DIGEST =
  'sha256:2e6d9da323071db5f28b89562393dcf9019b2a56052eb1dedf543ae0128a2e69';
const EXPECTED_PHASE_05_TRANSITION_DIGEST =
  'sha256:646c0aad81af634d1a06cf6f5c0b0b151e41f3b659d1ec1f62d1b2b513db4f53';
const EXPECTED_CANDIDATE_RAW_DIGEST =
  'sha256:97305d8244bb8148a8722bbd8567cb280f03ef7aa7e0b8a4ee4587e45f82bbbf';
const EXPECTED_CANDIDATE_INTERNAL_DIGEST =
  'sha256:33dc4e18e10545bf74dae5ed40bf664e1d1b7368de21120cebc66719317756b1';
const ACCEPTED_PHASE_05_COMMIT = '2fcf9c55723ca5bbc1e00756ed88c7ff749326c9';
const CATALOG_EDGE_TRIGGER_REF = 'change-trigger:catalog-edge-candidate';
const EXPECTED_DOMAIN_IDS = CATALOG.domains.map(domain => domain.id).sort();
const REQUIRED_BINDINGS = new Map([
  [
    'catalog',
    'artifacts/loop-architecture/package/architecture-domain-research-contract/vocabularies/architecture-domain-catalog.json',
  ],
  [
    'coverage',
    'artifacts/loop-architecture/package/architecture-domain-research-contract/vocabularies/architecture-domain-coverage-index.json',
  ],
  ['registry', 'artifacts/loop-architecture/registry/loop-artifact-index.md'],
  [
    'documentation',
    'artifacts/loop-architecture/package/documentation-surface-contract/vocabularies/documentation-surface-catalog.json',
  ],
]);
const FORBIDDEN_OWNER_PREFIXES = [
  'artifact-role:',
  'directory:',
  'document-role:',
  'generated-view:',
  'provider:',
  'responsibility-owner:architecture-domain:',
  'runtime-layer:',
  'tool:',
];
const repositoryFormattedRecordTextCache = new WeakMap();

function canonicalize(value) {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map(key => [key, canonicalize(value[key])]),
    );
  }
  return value;
}

function sha256(value) {
  return `sha256:${crypto.createHash('sha256').update(value).digest('hex')}`;
}

function computedDigest(record) {
  const copy = structuredClone(record);
  if (copy.integrity && typeof copy.integrity === 'object') delete copy.integrity.digest;
  return sha256(JSON.stringify(canonicalize(copy)));
}

function finding(id, reason, pointer = '$', category = 'referential', relatedIds = []) {
  return {
    severity: 'issue',
    id,
    pointer,
    reason,
    category,
    relatedIds: [...new Set(relatedIds)].sort(),
  };
}

function sorted(values) {
  return [...new Set(values)].sort();
}

function duplicates(values) {
  const seen = new Set();
  const repeated = new Set();
  for (const value of values) {
    if (seen.has(value)) repeated.add(value);
    seen.add(value);
  }
  return [...repeated].sort();
}

function duplicateJsonKeys(text) {
  const duplicatesFound = [];
  const stack = [];
  let index = 0;
  let expectingKey = false;
  while (index < text.length) {
    const character = text[index];
    if (/\s/.test(character)) {
      index += 1;
      continue;
    }
    if (character === '{') {
      stack.push({ type: 'object', keys: new Set(), expectingKey: true });
      expectingKey = true;
      index += 1;
      continue;
    }
    if (character === '[') {
      stack.push({ type: 'array' });
      expectingKey = false;
      index += 1;
      continue;
    }
    if (character === '}' || character === ']') {
      stack.pop();
      expectingKey = false;
      index += 1;
      continue;
    }
    if (character === ',') {
      const current = stack.at(-1);
      if (current?.type === 'object') current.expectingKey = true;
      expectingKey = current?.type === 'object';
      index += 1;
      continue;
    }
    if (character === '"') {
      const start = index;
      index += 1;
      while (index < text.length) {
        if (text[index] === '\\') {
          index += 2;
          continue;
        }
        if (text[index] === '"') {
          index += 1;
          break;
        }
        index += 1;
      }
      const current = stack.at(-1);
      let cursor = index;
      while (cursor < text.length && /\s/.test(text[cursor])) cursor += 1;
      if (current?.type === 'object' && current.expectingKey && text[cursor] === ':') {
        const key = JSON.parse(text.slice(start, index));
        if (current.keys.has(key)) duplicatesFound.push(key);
        current.keys.add(key);
        current.expectingKey = false;
        expectingKey = false;
      }
      continue;
    }
    expectingKey = false;
    index += 1;
  }
  void expectingKey;
  return sorted(duplicatesFound);
}

function add(map, key, value) {
  if (!map.has(key)) map.set(key, new Set());
  map.get(key).add(value);
}

function keyedRefs(map) {
  return [...map.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([key, values]) => ({ key, refs: sorted(values) }));
}

function countStructure(value) {
  if (Array.isArray(value))
    return value.reduce(
      (total, item) => {
        const nested = countStructure(item);
        return {
          objectProperties: total.objectProperties + nested.objectProperties,
          arrayItems: total.arrayItems + 1 + nested.arrayItems,
        };
      },
      { objectProperties: 0, arrayItems: 0 },
    );
  if (!value || typeof value !== 'object') return { objectProperties: 0, arrayItems: 0 };
  return Object.values(value).reduce(
    (total, item) => {
      const nested = countStructure(item);
      return {
        objectProperties: total.objectProperties + nested.objectProperties,
        arrayItems: total.arrayItems + nested.arrayItems,
      };
    },
    { objectProperties: Object.keys(value).length, arrayItems: 0 },
  );
}

function textMeasurements(text) {
  return {
    bytes: Buffer.byteLength(text),
    lines: text.endsWith('\n') ? text.split('\n').length - 1 : text.split('\n').length,
  };
}

function repositoryFormatJsonText(text) {
  const temporaryDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'semantic-ir-format-'));
  const temporaryPath = path.join(temporaryDirectory, 'candidate.json');
  try {
    fs.writeFileSync(temporaryPath, text);
    const result = childProcess.spawnSync(
      process.execPath,
      [FORMATTER_PATH, '--write', temporaryPath],
      {
        cwd: REPOSITORY_ROOT,
        encoding: 'utf8',
        env: process.env,
      },
    );
    if (result.error) throw result.error;
    if (result.status !== 0)
      throw new Error(
        `repository formatter failed (${result.status}): ${result.stderr || result.stdout}`,
      );
    return fs.readFileSync(temporaryPath, 'utf8');
  } finally {
    fs.rmSync(temporaryDirectory, { recursive: true, force: true });
  }
}

function repositoryFormattedRecordText(record) {
  const serializedText = `${JSON.stringify(record, null, 2)}\n`;
  const cached = repositoryFormattedRecordTextCache.get(record);
  if (cached?.serializedText === serializedText) return cached.formattedText;
  const formattedText = repositoryFormatJsonText(serializedText);
  repositoryFormattedRecordTextCache.set(record, { serializedText, formattedText });
  return formattedText;
}

function indexMeasurements(indexes) {
  const text = `${JSON.stringify(indexes, null, 2)}\n`;
  const rowCount = Object.values(indexes).reduce((total, rows) => total + rows.length, 0);
  let refCount = 0;
  const visit = value => {
    if (Array.isArray(value)) {
      refCount += value.filter(item => typeof item === 'string').length;
      value.forEach(visit);
    } else if (value && typeof value === 'object') {
      Object.values(value).forEach(visit);
    }
  };
  visit(indexes);
  return {
    indexCount: Object.keys(indexes).length,
    rows: rowCount,
    refs: refCount,
    bytes: Buffer.byteLength(text),
    digest: sha256(JSON.stringify(canonicalize(indexes))),
  };
}

function knownImpactIds(record) {
  return sorted([
    ...record.materialRules.flatMap(rule =>
      rule.sourceLocations.map(location => location.sourceRef),
    ),
    ...record.materialRules.map(rule => rule.ruleId),
    ...record.domains.map(domain => domain.domainId),
    ...record.contracts.map(contract => contract.contractRef),
    ...record.contextMapEdges.map(edge => edge.edgeRef),
    ...record.materialRules.flatMap(rule => rule.consumerRefs),
    ...record.contracts.flatMap(contract => contract.consumerRefs),
    ...record.contextMapEdges.flatMap(edge => edge.invalidationTriggerRefs),
  ]);
}

function buildIndexes(record, options = {}) {
  const sourceToRules = new Map();
  const ruleToSources = new Map();
  const domainToRules = new Map(record.domains.map(domain => [domain.domainId, new Set()]));
  const ruleRelations = [];
  const domainProvided = new Map(record.domains.map(domain => [domain.domainId, new Set()]));
  const domainConsumed = new Map(record.domains.map(domain => [domain.domainId, new Set()]));
  const contractProviders = new Map();
  const contractConsumers = new Map();
  const contractConsumerRefs = new Map();
  const consumerContracts = new Map();
  const forward = new Map(record.domains.map(domain => [domain.domainId, new Set()]));
  const reverse = new Map(record.domains.map(domain => [domain.domainId, new Set()]));

  for (const contract of record.contracts) {
    contractProviders.set(contract.contractRef, new Set(contract.providerDomainIds));
    contractConsumers.set(contract.contractRef, new Set(contract.consumerDomainIds));
    contractConsumerRefs.set(contract.contractRef, new Set(contract.consumerRefs));
    for (const domainId of contract.providerDomainIds)
      add(domainProvided, domainId, contract.contractRef);
    for (const domainId of contract.consumerDomainIds)
      add(domainConsumed, domainId, contract.contractRef);
    for (const consumerRef of contract.consumerRefs)
      add(consumerContracts, consumerRef, contract.contractRef);
  }

  for (const rule of record.materialRules) {
    const sourceRefs = sorted(rule.sourceLocations.map(location => location.sourceRef));
    ruleToSources.set(rule.ruleId, new Set(sourceRefs));
    for (const sourceRef of sourceRefs) add(sourceToRules, sourceRef, rule.ruleId);
    const relations = [];
    if (rule.primaryDomain.status === 'bound') {
      relations.push({
        relation: 'primary',
        status: 'bound',
        domainId: rule.primaryDomain.domainId,
      });
      add(domainToRules, rule.primaryDomain.domainId, `${rule.ruleId}:primary`);
    } else {
      relations.push({ relation: 'primary', status: 'domain_pending' });
    }
    for (const secondary of [...rule.secondaryDomainRelations].sort((left, right) =>
      left.domainId.localeCompare(right.domainId),
    )) {
      relations.push({ relation: 'secondary', status: 'bound', domainId: secondary.domainId });
      add(domainToRules, secondary.domainId, `${rule.ruleId}:secondary`);
    }
    ruleRelations.push({ ruleId: rule.ruleId, relations });
  }

  for (const edge of record.contextMapEdges) {
    add(forward, edge.sourceDomainId, edge.edgeRef);
    add(reverse, edge.targetDomainId, edge.edgeRef);
  }

  const domainToRuleRelations = [...domainToRules.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([domainId, encoded]) => ({
      domainId,
      relations: sorted(encoded).map(value => {
        const separator = value.lastIndexOf(':');
        return { ruleId: value.slice(0, separator), relation: value.slice(separator + 1) };
      }),
    }));

  const normalized = {
    sourceToRuleIds: keyedRefs(sourceToRules),
    ruleToSourceRefs: keyedRefs(ruleToSources),
    ruleToDomainRelations: ruleRelations.sort((left, right) =>
      left.ruleId.localeCompare(right.ruleId),
    ),
    domainToRuleRelations,
    domainToProvidedContractRefs: keyedRefs(domainProvided),
    domainToConsumedContractRefs: keyedRefs(domainConsumed),
    contractToProviderDomainIds: keyedRefs(contractProviders),
    contractToConsumerDomainIds: keyedRefs(contractConsumers),
    contractToConsumerRefs: keyedRefs(contractConsumerRefs),
    consumerToContractRefs: keyedRefs(consumerContracts),
    contextMapForward: keyedRefs(forward),
    contextMapReverse: keyedRefs(reverse),
    sourceInvalidationClosures: [],
  };

  const ruleIds = new Set(record.materialRules.map(rule => rule.ruleId));
  const domainIds = new Set(record.domains.map(domain => domain.domainId));
  const contractRefs = new Set(record.contracts.map(contract => contract.contractRef));
  const edgeRefs = new Set(record.contextMapEdges.map(edge => edge.edgeRef));
  const consumerRefs = new Set([
    ...record.materialRules.flatMap(rule => rule.consumerRefs),
    ...record.contracts.flatMap(contract => contract.consumerRefs),
  ]);
  const adjacency =
    options.adjacency ||
    (record.qualificationStage === 'proposed_candidate'
      ? semanticImpactGraph(record, {
          onConstructed: options.onSemanticAdjacencyConstructed,
        })
      : semanticAdjacency(record, {
          onConstructed: options.onSemanticAdjacencyConstructed,
        }));
  normalized.sourceInvalidationClosures = normalized.sourceToRuleIds.map(entry => {
    const closure = impactClosure(record, [entry.key], adjacency);
    const affectedConsumers = closure.filter(ref => consumerRefs.has(ref));
    return {
      sourceRef: entry.key,
      ruleIds: closure.filter(ref => ruleIds.has(ref)),
      domainIds: closure.filter(ref => domainIds.has(ref)),
      contractRefs: closure.filter(ref => contractRefs.has(ref)),
      edgeRefs: closure.filter(ref => edgeRefs.has(ref)),
      consumerRefs: affectedConsumers,
      generatedProjectionRefs: affectedConsumers.filter(ref =>
        ref.startsWith('generated-projection:'),
      ),
    };
  });
  return normalized;
}

function semanticAdjacency(record, options = {}) {
  options.onConstructed?.();
  const adjacency = new Map();
  const connect = (left, right) => {
    add(adjacency, left, right);
    add(adjacency, right, left);
  };
  for (const rule of record.materialRules) {
    for (const location of rule.sourceLocations) connect(location.sourceRef, rule.ruleId);
    if (rule.primaryDomain.status === 'bound') connect(rule.ruleId, rule.primaryDomain.domainId);
    for (const relation of rule.secondaryDomainRelations) connect(rule.ruleId, relation.domainId);
    for (const ref of [...rule.providedContractRefs, ...rule.consumedContractRefs])
      connect(rule.ruleId, ref);
    for (const ref of rule.contextMapEdgeRefs) connect(rule.ruleId, ref);
    for (const ref of rule.consumerRefs) connect(rule.ruleId, ref);
  }
  for (const contract of record.contracts) {
    for (const domainId of [...contract.providerDomainIds, ...contract.consumerDomainIds])
      connect(contract.contractRef, domainId);
    for (const consumerRef of contract.consumerRefs) connect(contract.contractRef, consumerRef);
  }
  for (const edge of record.contextMapEdges) {
    connect(edge.edgeRef, edge.sourceDomainId);
    connect(edge.edgeRef, edge.targetDomainId);
    for (const triggerRef of edge.invalidationTriggerRefs) connect(triggerRef, edge.edgeRef);
    for (const ruleRef of edge.ruleRefs) connect(edge.edgeRef, ruleRef);
    if (edge.providedContract.status === 'bound')
      connect(edge.edgeRef, edge.providedContract.contractRef);
    if (edge.consumedContract.status === 'bound')
      connect(edge.edgeRef, edge.consumedContract.contractRef);
  }
  return adjacency;
}

function semanticImpactGraph(record, options = {}) {
  options.onConstructed?.();
  const graph = new Map(knownImpactIds(record).map(identifier => [identifier, []]));
  const connect = (from, to, propagation = 'always') => {
    if (!graph.has(from)) graph.set(from, []);
    if (!graph.has(to)) graph.set(to, []);
    const arcs = graph.get(from);
    if (!arcs.some(arc => arc.target === to && arc.propagation === propagation))
      arcs.push({ target: to, propagation });
  };

  for (const rule of record.materialRules) {
    for (const location of rule.sourceLocations) connect(location.sourceRef, rule.ruleId);
    if (rule.primaryDomain.status === 'bound') connect(rule.ruleId, rule.primaryDomain.domainId);
    for (const relation of rule.secondaryDomainRelations) connect(rule.ruleId, relation.domainId);
    for (const ref of [...rule.providedContractRefs, ...rule.consumedContractRefs])
      connect(rule.ruleId, ref);
    for (const ref of rule.contextMapEdgeRefs) connect(rule.ruleId, ref);
    for (const ref of rule.consumerRefs) connect(rule.ruleId, ref);
  }

  for (const domain of record.domains) {
    for (const ref of [...domain.providedContractRefs, ...domain.consumedContractRefs])
      connect(domain.domainId, ref, 'seed_only');
  }
  for (const contract of record.contracts) {
    for (const domainId of [...contract.providerDomainIds, ...contract.consumerDomainIds])
      connect(contract.contractRef, domainId, 'seed_only');
    for (const consumerRef of contract.consumerRefs)
      connect(contract.contractRef, consumerRef, 'seed_only');
  }
  for (const edge of record.contextMapEdges) {
    connect(edge.sourceDomainId, edge.edgeRef, 'seed_only');
    connect(edge.targetDomainId, edge.edgeRef, 'seed_only');
    connect(edge.edgeRef, edge.sourceDomainId, 'seed_only');
    connect(edge.edgeRef, edge.targetDomainId, 'seed_only');
    for (const triggerRef of edge.invalidationTriggerRefs) connect(triggerRef, edge.edgeRef);
    for (const ruleRef of edge.ruleRefs) connect(edge.edgeRef, ruleRef, 'seed_only');
    for (const disposition of [edge.providedContract, edge.consumedContract]) {
      if (disposition.status !== 'bound') continue;
      connect(edge.edgeRef, disposition.contractRef, 'seed_only');
      connect(disposition.contractRef, edge.edgeRef, 'seed_only');
    }
  }
  for (const arcs of graph.values())
    arcs.sort((left, right) =>
      `${left.target}:${left.propagation}`.localeCompare(`${right.target}:${right.propagation}`),
    );
  return graph;
}

function impactClosure(record, changedIds, adjacency = semanticImpactGraph(record)) {
  const queue = sorted(changedIds);
  const seeds = new Set(queue);
  const visited = new Set();
  while (queue.length) {
    const current = queue.shift();
    if (visited.has(current)) continue;
    visited.add(current);
    const arcs = adjacency.get(current) || [];
    for (const adjacent of arcs) {
      const target = typeof adjacent === 'string' ? adjacent : adjacent.target;
      const propagation = typeof adjacent === 'string' ? 'always' : adjacent.propagation;
      if (propagation === 'seed_only' && !seeds.has(current)) continue;
      if (!visited.has(target)) queue.push(target);
    }
    queue.sort();
  }
  return sorted(visited);
}

function inspectPrivacy(value, pointer = '$', findings = []) {
  if (typeof value === 'string') {
    if (/^\/(?:Users|home|tmp|private|var\/folders)\//.test(value) || /^[A-Za-z]:\\/.test(value))
      findings.push(
        finding(
          'privacy_absolute_path',
          'tracked IR contains an absolute local path',
          pointer,
          'privacy',
        ),
      );
    if (/\b(?:prompt body|chain[-_ ]of[-_ ]thought|private reasoning|transcript)\b/i.test(value))
      findings.push(
        finding(
          'privacy_reasoning_payload',
          'tracked IR contains private prompt or reasoning content',
          pointer,
          'privacy',
        ),
      );
    if (/\b(?:term_[0-9a-f-]+|dcap_[A-Za-z0-9_-]+)\b/.test(value))
      findings.push(
        finding(
          'privacy_runtime_handle',
          'tracked IR contains a runtime handle',
          pointer,
          'privacy',
        ),
      );
    if (/\b(?:api[_-]?key|access[_-]?token|secret|credential)\s*[:=]/i.test(value))
      findings.push(
        finding(
          'privacy_credential',
          'tracked IR contains credential-like content',
          pointer,
          'privacy',
        ),
      );
  } else if (Array.isArray(value)) {
    value.forEach((item, index) => inspectPrivacy(item, `${pointer}.${index}`, findings));
  } else if (value && typeof value === 'object') {
    for (const [key, item] of Object.entries(value))
      inspectPrivacy(item, `${pointer}.${key}`, findings);
  }
  return findings;
}

function snapshotBindingBytes(repositoryCommit, sourceRef, caches) {
  if (!/^[0-9a-f]{40}$/.test(repositoryCommit)) {
    const error = new Error('source snapshot repositoryCommit is not a full Git object ID');
    error.findingId = 'binding_snapshot_commit_unavailable';
    throw error;
  }
  if (!caches.commits.has(repositoryCommit)) {
    try {
      childProcess.execFileSync('git', ['cat-file', '-e', `${repositoryCommit}^{commit}`], {
        cwd: REPOSITORY_ROOT,
        stdio: 'pipe',
      });
    } catch {
      const error = new Error(`source snapshot commit ${repositoryCommit} is unavailable`);
      error.findingId = 'binding_snapshot_commit_unavailable';
      throw error;
    }
    caches.commits.add(repositoryCommit);
  }
  const key = `${repositoryCommit}\0${sourceRef}`;
  if (!caches.bytes.has(key)) {
    try {
      caches.bytes.set(
        key,
        childProcess.execFileSync('git', ['show', `${repositoryCommit}:${sourceRef}`], {
          cwd: REPOSITORY_ROOT,
          maxBuffer: 16 * 1024 * 1024,
          stdio: ['ignore', 'pipe', 'pipe'],
        }),
      );
    } catch {
      const error = new Error(
        `source snapshot path ${sourceRef} is unavailable at ${repositoryCommit}`,
      );
      error.findingId = 'binding_snapshot_path_unavailable';
      throw error;
    }
  }
  return caches.bytes.get(key);
}

function bindingDigest(binding, repositoryCommit, caches) {
  const absolute = path.resolve(REPOSITORY_ROOT, binding.sourceRef);
  if (!absolute.startsWith(path.resolve(REPOSITORY_ROOT, 'artifacts') + path.sep)) return null;
  const bytes = snapshotBindingBytes(repositoryCommit, binding.sourceRef, caches);
  if (binding.digestKind === 'raw_sha256') return sha256(bytes);
  const key = `${repositoryCommit}\0${binding.sourceRef}`;
  if (!caches.documents.has(key)) caches.documents.set(key, JSON.parse(bytes.toString('utf8')));
  return computedDigest(caches.documents.get(key));
}

function ruleSetDigest(record) {
  const normalized = record.materialRules
    .map(rule => ({ ruleId: rule.ruleId, sourceLocations: rule.sourceLocations }))
    .sort((left, right) => left.ruleId.localeCompare(right.ruleId));
  return sha256(JSON.stringify(canonicalize(normalized)));
}

function edgeSetDigest(record) {
  const normalized = record.contextMapEdges
    .map(edge => ({
      sourceDomainId: edge.compatibilityTuple.from,
      targetDomainId: edge.compatibilityTuple.to,
      relation: edge.compatibilityTuple.relation,
    }))
    .sort((left, right) => JSON.stringify(left).localeCompare(JSON.stringify(right)));
  return sha256(JSON.stringify(canonicalize(normalized)));
}

function setDigest(value) {
  return sha256(JSON.stringify(canonicalize(value)));
}

function resolvedDeferments(record) {
  const policies = new Map(
    (record.defermentPolicyDefinitions || []).map(policy => [policy.policyRef, policy]),
  );
  return (record.deferments || []).map(deferment => {
    if (!deferment.policyRef) return deferment;
    const policy = policies.get(deferment.policyRef);
    if (!policy) return deferment;
    const { policyRef, ...policyFields } = policy;
    const { policyRef: ignored, ...targetFields } = deferment;
    void ignored;
    return { ...targetFields, ...policyFields };
  });
}

function derivedOwnerPendingItems(record) {
  return [
    ...record.domains
      .filter(domain => domain.validationOwner.status === 'owner_pending')
      .map(domain => ({
        targetKind: 'domain',
        targetRef: domain.domainId,
        status: 'owner_pending',
        limitations: domain.limitations,
      })),
    ...record.materialRules
      .filter(rule => rule.ownerDisposition.status === 'owner_pending')
      .map(rule => ({
        targetKind: 'rule',
        targetRef: rule.ruleId,
        status: 'owner_pending',
        limitations: rule.limitations,
      })),
    ...record.contracts
      .filter(contract => contract.disposition === 'owner_pending')
      .map(contract => ({
        targetKind: 'contract',
        targetRef: contract.contractRef,
        status: 'owner_pending',
        limitations: contract.limitations,
      })),
    ...record.contextMapEdges
      .filter(edge => edge.translationBoundary.ownerDisposition.status === 'owner_pending')
      .map(edge => ({
        targetKind: 'translation',
        targetRef: edge.edgeRef,
        status: 'owner_pending',
        limitations: edge.limitations,
      })),
  ].sort((left, right) =>
    `${left.targetKind}:${left.targetRef}`.localeCompare(`${right.targetKind}:${right.targetRef}`),
  );
}

function buildIndexProjection(record, indexes = buildIndexes(record)) {
  const measured = indexMeasurements(indexes);
  return {
    projectionVersion: 'derived-semantic-index-projection/v1',
    impactAlgorithm: 'typed-directed-seed-bounded/v1',
    indexCount: measured.indexCount,
    rowCount: measured.rows,
    refCount: measured.refs,
    derivedBytes: measured.bytes,
    sourceClosureCount: indexes.sourceInvalidationClosures.length,
    digest: measured.digest,
  };
}

function fanOutMeasurements(record) {
  const graph = semanticImpactGraph(record);
  const knownIds = knownImpactIds(record);
  const sourceIds = sorted(
    record.materialRules.flatMap(rule => rule.sourceLocations.map(location => location.sourceRef)),
  );
  const observations = knownIds.map(identifier => ({
    identifier,
    affectedCount: impactClosure(record, [identifier], graph).length,
  }));
  const distribution = values =>
    [
      ...values.reduce((counts, value) => {
        counts.set(value, (counts.get(value) || 0) + 1);
        return counts;
      }, new Map()),
    ]
      .sort(([left], [right]) => left - right)
      .map(([affectedCount, identityCount]) => ({ affectedCount, identityCount }));
  const summarize = selected => {
    const counts = selected.map(item => item.affectedCount);
    const total = counts.reduce((sum, count) => sum + count, 0);
    return {
      identityCount: selected.length,
      minimum: Math.min(...counts),
      maximum: Math.max(...counts),
      total,
      averageMilli: Math.round((total * 1000) / selected.length),
      distribution: distribution(counts),
    };
  };
  const sourceObservations = observations.filter(item => sourceIds.includes(item.identifier));
  const directRulesBySource = new Map();
  for (const rule of record.materialRules)
    for (const location of rule.sourceLocations)
      add(directRulesBySource, location.sourceRef, rule.ruleId);
  const ruleIds = new Set(record.materialRules.map(rule => rule.ruleId));
  const domainIds = new Set(record.domains.map(domain => domain.domainId));
  const siblingRuleFanOutViolations = sourceIds.filter(sourceRef => {
    const direct = directRulesBySource.get(sourceRef) || new Set();
    return impactClosure(record, [sourceRef], graph).some(
      identifier => ruleIds.has(identifier) && !direct.has(identifier),
    );
  }).length;
  const deferredEdgeDomainBridgeViolations = record.domains.filter(domain =>
    impactClosure(record, [domain.domainId], graph).some(
      identifier => domainIds.has(identifier) && identifier !== domain.domainId,
    ),
  ).length;
  const catalogAffected = impactClosure(record, [CATALOG_EDGE_TRIGGER_REF], graph);
  const catalogEdgeCandidateCount = catalogAffected.filter(identifier =>
    identifier.startsWith('edge-candidate:'),
  ).length;
  return {
    allKnownIds: summarize(observations),
    sources: summarize(sourceObservations),
    selectivity: {
      identitiesBelowFullClosure: observations.filter(item => item.affectedCount < knownIds.length)
        .length,
      siblingRuleFanOutViolations,
      deferredEdgeDomainBridgeViolations,
      catalogEdgeCandidateCount,
    },
  };
}

function duplicationMeasurements(record) {
  const inlinePolicyFields = [
    'reason',
    'nonEnforcementBoundary',
    'reassessmentOwnerRef',
    'wakeConditions',
    'invalidationConditions',
  ];
  return {
    storedOwnerPendingItems: record.ownerPendingItems?.length || 0,
    derivedOwnerPendingItems: derivedOwnerPendingItems(record).length,
    storedSuccessorDefermentRefs: record.phase10Consumption?.unresolvedDefermentRefs?.length || 0,
    storedInlinePolicyPayloads: (record.deferments || []).filter(deferment =>
      inlinePolicyFields.some(field => Object.hasOwn(deferment, field)),
    ).length,
    sharedPolicyDefinitions: record.defermentPolicyDefinitions?.length || 0,
    resolvedDeferments: resolvedDeferments(record).length,
  };
}

function documentMeasurements(record, text) {
  return {
    ...textMeasurements(text),
    ...countStructure(record),
  };
}

function maintenanceMeasurements(checkerText, schemaText) {
  const checker = textMeasurements(checkerText);
  const schema = {
    ...textMeasurements(schemaText),
    objectProperties: countStructure(JSON.parse(schemaText)).objectProperties,
  };
  return {
    checker: {
      baselineLines: 1111,
      candidateLines: checker.lines,
      deltaLines: checker.lines - 1111,
      baselineBytes: 38902,
      candidateBytes: checker.bytes,
      deltaBytes: checker.bytes - 38902,
    },
    schema: {
      baselineLines: 761,
      candidateLines: schema.lines,
      deltaLines: schema.lines - 761,
      baselineBytes: 23922,
      candidateBytes: schema.bytes,
      deltaBytes: schema.bytes - 23922,
      baselineObjectProperties: 677,
      candidateObjectProperties: schema.objectProperties,
      deltaObjectProperties: schema.objectProperties - 677,
    },
  };
}

function acceptedMaintenanceMeasurements() {
  const caches = { bytes: new Map(), commits: new Set(), documents: new Map() };
  return maintenanceMeasurements(
    snapshotBindingBytes(ACCEPTED_PHASE_05_COMMIT, CHECKER_REF, caches).toString('utf8'),
    snapshotBindingBytes(ACCEPTED_PHASE_05_COMMIT, SCHEMA_REF, caches).toString('utf8'),
  );
}

function currentMaintenanceMeasurements() {
  return maintenanceMeasurements(
    fs.readFileSync(CHECKER_PATH, 'utf8'),
    fs.readFileSync(SCHEMA_PATH, 'utf8'),
  );
}

function isAcceptedCandidate(record, sourceText) {
  if (sourceText) return sha256(sourceText) === EXPECTED_CANDIDATE_RAW_DIGEST;
  return (
    record.integrity?.digest === EXPECTED_CANDIDATE_INTERNAL_DIGEST &&
    computedDigest(record) === EXPECTED_CANDIDATE_INTERNAL_DIGEST
  );
}

function optimizationMeasurements(record, sourceText, options = {}) {
  const baselineText = fs.readFileSync(BASELINE_IR_PATH, 'utf8');
  const baseline = JSON.parse(baselineText);
  const candidateText = sourceText || `${JSON.stringify(record, null, 2)}\n`;
  const baselineIndexes = baseline.indexes;
  const candidateIndexes = buildIndexes(record);
  const baselineIndexMeasurements = indexMeasurements(baselineIndexes);
  const candidateIndexMeasurements = indexMeasurements(candidateIndexes);
  const baselineDocument = documentMeasurements(baseline, baselineText);
  const candidateDocument = documentMeasurements(record, candidateText);
  return {
    interpretation: 'observed_values_not_budgets',
    measurementVersion: 'phase-05-optimization-accounting/v1',
    methods: {
      bytes: 'utf8_file_bytes',
      lines: 'physical_lines',
      objectProperties: 'recursive_object_key_count',
      arrayItems: 'recursive_array_item_count',
      indexRows: 'sum_of_13_top_level_index_array_lengths',
      indexRefs: 'recursive_string_array_item_count',
      fanOut: 'typed_directed_closure_including_changed_identity',
      average: 'integer_milli_units',
    },
    phase00Baseline: {
      ...baselineDocument,
      indexes: baselineIndexMeasurements,
      duplication: duplicationMeasurements(baseline),
    },
    candidate: {
      ...candidateDocument,
      indexes: candidateIndexMeasurements,
      duplication: duplicationMeasurements(record),
    },
    baselineToCandidateDelta: {
      bytes: candidateDocument.bytes - baselineDocument.bytes,
      lines: candidateDocument.lines - baselineDocument.lines,
      objectProperties: candidateDocument.objectProperties - baselineDocument.objectProperties,
      arrayItems: candidateDocument.arrayItems - baselineDocument.arrayItems,
      indexRows: candidateIndexMeasurements.rows - baselineIndexMeasurements.rows,
      indexRefs: candidateIndexMeasurements.refs - baselineIndexMeasurements.refs,
      indexBytes: candidateIndexMeasurements.bytes - baselineIndexMeasurements.bytes,
    },
    lookupHops: {
      sourceToRule: 1,
      sourceToPrimaryOrExplicitSecondaryDomain: 2,
      directDomainToIncidentContractOrEdge: 1,
      directContractToDeclaredDomainEdgeOrConsumer: 1,
      directEdgeToDeclaredDomainRuleOrContract: 1,
      catalogTriggerToEdgeCandidate: 1,
    },
    fanOut: fanOutMeasurements(record),
    shiftedCost: {
      storedIndexRows: record.indexes ? candidateIndexMeasurements.rows : 0,
      storedIndexRefs: record.indexes ? candidateIndexMeasurements.refs : 0,
      storedIndexBytes: record.indexes ? candidateIndexMeasurements.bytes : 0,
      compactProjectionBytes: record.indexProjection
        ? Buffer.byteLength(`${JSON.stringify(record.indexProjection, null, 2)}\n`)
        : 0,
      onDemandIndexRows: candidateIndexMeasurements.rows,
      onDemandIndexRefs: candidateIndexMeasurements.refs,
      onDemandIndexBytes: candidateIndexMeasurements.bytes,
      adjacencyConstructionsPerReport: 1,
    },
    maintenance: options.acceptedCandidate
      ? acceptedMaintenanceMeasurements()
      : currentMaintenanceMeasurements(),
  };
}

function candidateByteBinding(record, sourceText) {
  const physical = textMeasurements(sourceText);
  return {
    serialization: 'repository-prettier-final-bytes/v1',
    trackedBytes: physical.bytes,
    physicalLines: physical.lines,
    baselineDeltaBytes: record.optimizationMeasurements.baselineToCandidateDelta.bytes,
    baselineDeltaLines: record.optimizationMeasurements.baselineToCandidateDelta.lines,
    rawDigest: sha256(sourceText),
    internalDigest: computedDigest(record),
    populationDigests: populationDigests(record),
    compactIndexProjectionDigest: buildIndexProjection(record).digest,
  };
}

function stabilizeCandidate(record) {
  for (let attempt = 0; attempt < 8; attempt += 1) {
    record.integrity.digest = computedDigest(record);
    const formattedText = repositoryFormattedRecordText(record);
    const measured = optimizationMeasurements(record, formattedText);
    if (JSON.stringify(measured) !== JSON.stringify(record.optimizationMeasurements)) {
      record.optimizationMeasurements = measured;
      continue;
    }
    const internalDigest = computedDigest(record);
    if (record.integrity.digest !== internalDigest) {
      record.integrity.digest = internalDigest;
      continue;
    }
    const secondPass = repositoryFormatJsonText(formattedText);
    if (secondPass !== formattedText) continue;
    return formattedText;
  }
  throw new Error('candidate format-measure-digest cycle did not reach a stable fixed point');
}

function populationDigests(record) {
  return {
    domainPopulation: setDigest(sorted(record.domains.map(domain => domain.domainId))),
    materialRulePopulation: ruleSetDigest(record),
    contextMapEdgePopulation: edgeSetDigest(record),
    domainDispositions: setDigest(
      record.domains.map(domain => ({
        domainId: domain.domainId,
        disposition: domain.disposition,
        responsibilityStatements: domain.responsibilityStatements,
        nonResponsibilityStatements: domain.nonResponsibilityStatements,
        ubiquitousLanguageTerms: domain.ubiquitousLanguageTerms,
        invariants: domain.invariants,
        semanticOwner: domain.semanticOwner,
        validationOwner: domain.validationOwner,
        providedContractRefs: domain.providedContractRefs,
        consumedContractRefs: domain.consumedContractRefs,
        changeTriggerRefs: domain.changeTriggerRefs,
        qualificationDisposition: domain.qualificationDisposition,
        defermentRefs: domain.defermentRefs,
      })),
    ),
    materialRuleDispositions: setDigest(
      record.materialRules.map(rule => ({
        ruleId: rule.ruleId,
        primaryDomain: rule.primaryDomain,
        secondaryDomainDisposition: rule.secondaryDomainDisposition,
        secondaryDomainRelations: rule.secondaryDomainRelations,
        providedContractRefs: rule.providedContractRefs,
        consumedContractRefs: rule.consumedContractRefs,
        contextMapEdgeRefs: rule.contextMapEdgeRefs,
        ownerDisposition: rule.ownerDisposition,
        consumerRefs: rule.consumerRefs,
        conflictRefs: rule.conflictRefs,
        qualificationDisposition: rule.qualificationDisposition,
        defermentRefs: rule.defermentRefs,
      })),
    ),
    contextMapEdgeDispositions: setDigest(
      record.contextMapEdges.map(edge => ({
        edgeRef: edge.edgeRef,
        compatibilityTuple: edge.compatibilityTuple,
        relationshipKind: edge.relationshipKind,
        direction: edge.direction,
        providedContract: edge.providedContract,
        consumedContract: edge.consumedContract,
        translationBoundary: edge.translationBoundary,
        ruleRefs: edge.ruleRefs,
        qualificationDisposition: edge.qualificationDisposition,
        defermentRefs: edge.defermentRefs,
      })),
    ),
    deferments: setDigest(resolvedDeferments(record)),
  };
}

function proposedPrimaryDomain(candidate) {
  const exact = {
    documentation_roles: 'architecture_language_and_boundaries',
    artifact_discovery: 'knowledge_context_and_evidence',
    workflow_pattern_selection: 'routing_and_pattern_selection',
    workflow_pattern_execution: 'execution_handoff_synthesis_and_review',
    pattern_observation: 'observability_feedback_and_improvement',
    loop_package_lifecycle: 'runtime_state_lifecycle_and_recovery',
    current_candidate_evidence: 'knowledge_context_and_evidence',
    'follow_up.source_completion_settlement': 'runtime_state_lifecycle_and_recovery',
    'follow_up.changed_owned_gap': 'work_coordination_and_phase_control',
    'follow_up.validation_feasibility': 'quality_gates_evaluation_and_promotion',
    'follow_up.flow_observation': 'observability_feedback_and_improvement',
    'engineering-rubric-assessor.prompt-contract/v1':
      'agent_responsibility_and_instruction_quality',
    'example.dynamic-agent.prompt-quality': 'agent_responsibility_and_instruction_quality',
    'admission:owner-document': 'authority_admission_and_assurance',
    'transient-lifecycle-hardening-rollback': 'runtime_state_lifecycle_and_recovery',
    'policy:phase-runtime-evidence-retention/v1': 'artifact_memory_privacy_and_retention',
    phase_transition_policy: 'work_coordination_and_phase_control',
    authority_policy: 'authority_admission_and_assurance',
    approval_policy: 'authority_admission_and_assurance',
    settlement_policy: 'runtime_state_lifecycle_and_recovery',
    evidence_freshness_policy: 'knowledge_context_and_evidence',
    'six-mode-non-runtime-readiness-and-review-hardening': 'routing_and_pattern_selection',
    'six-mode-hitl-feedback-and-improvement-phase-40': 'routing_and_pattern_selection',
    'KRG-001': 'knowledge_context_and_evidence',
    'KRG-002': 'knowledge_context_and_evidence',
    'KRG-003': 'artifact_memory_privacy_and_retention',
    'KRG-004': 'knowledge_context_and_evidence',
    'KRG-005': 'artifact_memory_privacy_and_retention',
    'KRG-006': 'quality_gates_evaluation_and_promotion',
    'KRG-007': 'knowledge_context_and_evidence',
    'KRG-008': 'knowledge_context_and_evidence',
  };
  if (exact[candidate.declaredId]) return exact[candidate.declaredId];
  if (candidate.ruleKind === 'patternId') return 'routing_and_pattern_selection';
  if (candidate.ruleKind === 'phaseId') return 'work_coordination_and_phase_control';
  if (candidate.ruleKind === 'criterionId') return 'quality_gates_evaluation_and_promotion';
  if (candidate.ruleKind === 'requirementId') return 'architecture_language_and_boundaries';
  if (candidate.ruleKind === 'decisionId') return 'routing_and_pattern_selection';
  if (/^accounting\./.test(candidate.declaredId)) return 'observability_feedback_and_improvement';
  return null;
}

function candidateFromInventory(baseline, inventory) {
  const record = structuredClone(baseline);
  const candidates = new Map(
    inventory.materialRuleCandidates.map(candidate => [candidate.candidateId, candidate]),
  );
  const limitationDefinitions = [
    [
      'limitation:candidate-awaits-external-acceptance',
      'Every proposed semantic disposition remains subject to independent validation and exact owner acceptance.',
    ],
    [
      'limitation:deterministic-check-no-authority',
      'Passing deterministic validation grants no owner, phase, capability, effect, acceptance, publication, integration, runtime, settlement, or successor authority.',
    ],
    [
      'limitation:domain-details-deferred',
      'Unsupported non-responsibility, vocabulary, invariant, validation-owner, contract, and change-trigger details remain explicitly deferred per domain.',
    ],
    [
      'limitation:edge-closure-deferred',
      'Provided and consumed contracts, translation identity and ownership, and rule-to-edge closure remain explicitly deferred per edge.',
    ],
    [
      'limitation:phase-00-snapshot-only',
      'Coverage is bounded to the exact accepted Phase 00 snapshot and is not a claim about later repository state.',
    ],
    [
      'limitation:route-readiness-not-inferred',
      'Route readiness is not inferred from structural or referential validity.',
    ],
    [
      'limitation:rule-facets-deferred',
      'Secondary domains, contracts, edge relations, rule owner, consumers, delivery, and enforcement remain explicitly deferred per rule.',
    ],
    [
      'limitation:runtime-consumers-unprobed',
      'Runtime-consumer actuality was not probed by this report-only candidate.',
    ],
  ].map(([limitationRef, description]) => ({ limitationRef, description }));
  const defermentPolicyDefinitions = [
    {
      policyRef: 'deferment-policy:domain-facets',
      reason:
        'The catalog supplies purpose and research questions, while the authorized evidence does not supply accepted details for these remaining domain facets.',
      nonEnforcementBoundary:
        'The proposed domain boundary and common semantic owner do not enforce behavior or establish independent validation or final semantic acceptance.',
      reassessmentOwnerRef: 'owner:loop-architecture',
      wakeConditions: [
        'A domain owner supplies exact responsibility, vocabulary, invariant, validation-owner, contract, or change-trigger evidence for this domain.',
      ],
      invalidationConditions: [
        'The catalog domain identity, Phase 05 revision, or first-stage authorization digest changes.',
      ],
    },
    {
      policyRef: 'deferment-policy:edge-closure',
      reason:
        'The catalog supports the directional relationship tuple but does not name provided or consumed contracts, rule closure, or a translation or anti-corruption identity and owner.',
      nonEnforcementBoundary:
        'The context-map relation is descriptive collaboration evidence only and cannot enforce operation order, contract adoption, translation, runtime behavior, or successor readiness.',
      reassessmentOwnerRef: 'owner:loop-architecture',
      wakeConditions: [
        'Both endpoint owners supply exact contract direction, translation or anti-corruption disposition, translation owner, and rule closure evidence.',
      ],
      invalidationConditions: [
        'The catalog edge tuple, endpoint domain, Phase 05 revision, or material-rule population changes.',
      ],
    },
    {
      policyRef: 'deferment-policy:rule-facets-bound-primary',
      reason:
        'The Phase 00 semantic identifier supports the proposed primary domain, but the remaining rule relationships and ownership were recorded as unavailable.',
      nonEnforcementBoundary:
        'The rule disposition is report-only and cannot create semantic ownership, enforcement, consumer adoption, contract identity, or edge membership.',
      reassessmentOwnerRef: 'owner:loop-architecture',
      wakeConditions: [
        'The semantic owner supplies exact primary or secondary domain, contract, edge, owner, consumer, delivery, or enforcement evidence for this rule.',
      ],
      invalidationConditions: [
        'The rule identity, source location, source content, Phase 00 inventory digest, or architecture-domain catalog changes.',
      ],
    },
    {
      policyRef: 'deferment-policy:rule-facets-primary-pending',
      reason:
        'The Phase 00 semantic identifier does not uniquely support a primary domain, and all remaining rule relationships and ownership were recorded as unavailable.',
      nonEnforcementBoundary:
        'The rule disposition is report-only and cannot create semantic ownership, enforcement, consumer adoption, contract identity, or edge membership.',
      reassessmentOwnerRef: 'owner:loop-architecture',
      wakeConditions: [
        'The semantic owner supplies exact primary or secondary domain, contract, edge, owner, consumer, delivery, or enforcement evidence for this rule.',
      ],
      invalidationConditions: [
        'The rule identity, source location, source content, Phase 00 inventory digest, or architecture-domain catalog changes.',
      ],
    },
  ];
  const evidenceRef = 'external-evidence:phase00-final-inventory';
  const deferments = [];
  record.irRef = 'semantic-ir:artifact-architecture-domain-qualification-candidate';
  record.irRevision = 2;
  record.qualificationStage = 'proposed_candidate';
  record.sourceSnapshot.materialRuleCandidateBinding.disposition = 'qualified_candidate';
  record.sourceSnapshot.edgeCandidateBinding.disposition = 'qualified_candidate';
  record.externalEvidenceEnvelope = {
    version: 'cross-root-evidence-envelope/v1',
    mode: 'digest_only_read_only',
    locatorPolicy: 'runtime_supplied_untracked',
    bindings: [
      {
        evidenceRef,
        revision: 'phase-00/final',
        digest: EXPECTED_PHASE_00_INVENTORY_DIGEST,
        mediaType: 'application/json',
        required: true,
      },
      {
        evidenceRef: 'external-evidence:phase00-completed-transition',
        revision: 'phase-transition-record/v2',
        digest: EXPECTED_PHASE_00_DIGEST,
        mediaType: 'application/json',
        required: true,
      },
      {
        evidenceRef: 'external-evidence:phase05-first-stage-authorization',
        revision: 'phase-05/first-stage',
        digest: EXPECTED_PHASE_05_AUTHORIZATION_DIGEST,
        mediaType: 'text/markdown',
        required: true,
      },
      {
        evidenceRef: 'external-evidence:phase05-authorization-reassessment',
        revision: 'phase-05/reassessment',
        digest: EXPECTED_PHASE_05_REASSESSMENT_DIGEST,
        mediaType: 'text/markdown',
        required: true,
      },
      {
        evidenceRef: 'external-evidence:phase05-executing-transition',
        revision: 'phase-transition-record/v2',
        digest: EXPECTED_PHASE_05_TRANSITION_DIGEST,
        mediaType: 'application/json',
        required: true,
      },
    ],
  };
  record.defermentPolicyDefinitions = defermentPolicyDefinitions;
  record.domains = record.domains.map(domain => {
    const catalogDomain = CATALOG.domains.find(item => item.id === domain.domainId);
    const defermentRef = `deferment:domain-${domain.domainId}`;
    deferments.push({
      defermentRef,
      targetKind: 'domain',
      targetRef: domain.domainId,
      aspects: [
        'change_triggers',
        'consumed_contracts',
        'invariants',
        'non_responsibilities',
        'provided_contracts',
        'ubiquitous_language',
        'validation_owner',
      ],
      status: 'proposed_deferment',
      evidenceRefs: [
        'artifact-evidence:architecture-domain-catalog',
        'external-evidence:phase05-first-stage-authorization',
      ],
      policyRef: 'deferment-policy:domain-facets',
    });
    return {
      ...domain,
      disposition: 'revised',
      responsibilityStatements: [catalogDomain.purpose],
      nonResponsibilityStatements: [],
      ubiquitousLanguageTerms: [],
      invariants: [],
      semanticOwner: { status: 'bound', ownerRef: 'owner:loop-architecture' },
      validationOwner: { status: 'owner_pending' },
      providedContractRefs: [],
      consumedContractRefs: [],
      changeTriggerRefs: [],
      limitations: ['limitation:domain-details-deferred'],
      qualificationDisposition: 'proposed',
      evidenceRefs: [
        'artifact-evidence:architecture-domain-catalog',
        'external-evidence:phase05-first-stage-authorization',
      ],
      defermentRefs: [defermentRef],
    };
  });
  record.materialRules = record.materialRules.map(rule => {
    const candidate = candidates.get(rule.ruleId);
    if (!candidate) throw new Error(`inventory candidate missing for ${rule.ruleId}`);
    const domainId = proposedPrimaryDomain(candidate);
    const defermentRef = `deferment:rule-${rule.ruleId.slice('material-rule:'.length)}`;
    const aspects = [
      'consumed_contracts',
      'context_map_edges',
      'delivery_paths',
      'enforcement',
      'provided_contracts',
      'runtime_consumers',
      'secondary_domains',
      'semantic_owner',
    ];
    if (!domainId) aspects.push('primary_domain');
    deferments.push({
      defermentRef,
      targetKind: 'rule',
      targetRef: rule.ruleId,
      aspects: aspects.sort(),
      status: 'proposed_deferment',
      evidenceRefs: [evidenceRef, `artifact-evidence:${candidate.sourceRef}`],
      policyRef: domainId
        ? 'deferment-policy:rule-facets-bound-primary'
        : 'deferment-policy:rule-facets-primary-pending',
    });
    return {
      ...rule,
      sourceSemanticIdentity: { kind: candidate.ruleKind, value: candidate.declaredId },
      primaryDomain: domainId ? { status: 'bound', domainId } : { status: 'domain_pending' },
      secondaryDomainDisposition: { status: 'unavailable' },
      secondaryDomainRelations: [],
      providedContractRefs: [],
      consumedContractRefs: [],
      contextMapEdgeRefs: [],
      ownerDisposition: { status: 'owner_pending' },
      consumerRefs: [],
      conflictRefs: [],
      limitations: ['limitation:rule-facets-deferred'],
      qualificationDisposition: domainId ? 'proposed_bound' : 'proposed_deferred',
      evidenceRefs: [evidenceRef, `artifact-evidence:${candidate.sourceRef}`],
      defermentRefs: [defermentRef],
    };
  });
  record.contextMapEdges = record.contextMapEdges.map(edge => {
    const defermentRef = `deferment:edge-${edge.edgeRef.slice('edge-candidate:'.length)}`;
    deferments.push({
      defermentRef,
      targetKind: 'edge',
      targetRef: edge.edgeRef,
      aspects: [
        'consumed_contract',
        'provided_contract',
        'rule_mapping',
        'translation_identity',
        'translation_owner',
      ],
      status: 'proposed_deferment',
      evidenceRefs: ['artifact-evidence:architecture-domain-catalog'],
      policyRef: 'deferment-policy:edge-closure',
    });
    return {
      ...edge,
      providedContract: { status: 'contract_pending' },
      consumedContract: { status: 'contract_pending' },
      translationBoundary: { kind: 'pending', ownerDisposition: { status: 'owner_pending' } },
      ruleRefs: [],
      limitations: ['limitation:edge-closure-deferred'],
      qualificationDisposition: 'proposed_deferred',
      evidenceRefs: ['artifact-evidence:architecture-domain-catalog'],
      defermentRefs: [defermentRef],
    };
  });
  record.contracts = [];
  record.deferments = deferments.sort((left, right) =>
    left.defermentRef.localeCompare(right.defermentRef),
  );
  delete record.ownerPendingItems;
  record.conflicts = [];
  record.coverageDimensions = {
    file: { status: 'available', limitations: ['limitation:phase-00-snapshot-only'] },
    rule: { status: 'pending', limitations: ['limitation:rule-facets-deferred'] },
    relationship: { status: 'pending', limitations: ['limitation:edge-closure-deferred'] },
    route: { status: 'unavailable', limitations: ['limitation:route-readiness-not-inferred'] },
    runtime: { status: 'unavailable', limitations: ['limitation:runtime-consumers-unprobed'] },
  };
  record.limitationDefinitions = limitationDefinitions;
  record.limitations = [
    'limitation:candidate-awaits-external-acceptance',
    'limitation:deterministic-check-no-authority',
  ];
  record.observedBaselines = {
    interpretation: 'observed_baseline_not_budget',
    bytes: 204637,
    objectProperties: 3691,
    graphVertices: 174,
    undirectedLinks: 151,
    sourceClosures: 34,
  };
  record.phase10Consumption = {
    status: 'blocked_pending_external_acceptance',
    authorityEffect: 'none',
    successorActivation: 'none',
    domainModelRevision: 2,
    contextMapRevision: 2,
    unresolvedDefermentCount: record.deferments.length,
    unresolvedDefermentSetDigest: setDigest(
      record.deferments.map(item => item.defermentRef).sort(),
    ),
    limitations: ['limitation:candidate-awaits-external-acceptance'],
    invalidationConditions: [
      'Any bound source, domain, owner, rule identity, edge tuple, contract, translation, consumer, validation, review, or population digest changes.',
    ],
  };
  record.requirementDispositions = [
    {
      requirementId: 'P-EWO-011',
      status: 'proposed_partial',
      evidenceRefs: [
        'artifact-evidence:architecture-domain-catalog',
        'external-evidence:phase00-final-inventory',
      ],
      limitations: ['limitation:candidate-awaits-external-acceptance'],
      nonEnforcementBoundary:
        'The normalized domain, context-map, and coverage proposal does not establish owner acceptance or successor consumption.',
    },
    {
      requirementId: 'P-EWO-012',
      status: 'proposed_partial',
      evidenceRefs: [
        'artifact-evidence:architecture-domain-semantic-ir',
        'external-evidence:phase00-final-inventory',
      ],
      limitations: ['limitation:candidate-awaits-external-acceptance'],
      nonEnforcementBoundary:
        'The memoized indexes, source closures, observed baselines, and full/change-scoped equivalence remain report-only optimization evidence.',
    },
  ];
  record.populationDigests = populationDigests(record);
  delete record.indexes;
  record.indexProjection = buildIndexProjection(record);
  record.optimizationMeasurements = {};
  record.validation = {
    structuralValidity: true,
    referentialValidity: true,
    freshness: true,
    qualificationReady: false,
    semanticAcceptance: 'required_external',
  };
  stabilizeCandidate(record);
  return record;
}

function generateCandidateText(baseline, inventory) {
  const record = candidateFromInventory(baseline, inventory);
  const text = stabilizeCandidate(record);
  return { record, text, binding: candidateByteBinding(record, text) };
}

function qualificationReady(record, axes) {
  if (!axes.structuralValidity || !axes.referentialValidity || !axes.freshness) return false;
  if (
    record.sourceSnapshot.materialRuleCandidateBinding.disposition === 'unavailable' ||
    record.sourceSnapshot.edgeCandidateBinding.disposition === 'unqualified'
  )
    return false;
  if (record.conflicts.length || derivedOwnerPendingItems(record).length) return false;
  if (Object.values(record.coverageDimensions).some(item => item.status !== 'available'))
    return false;
  if (record.domains.some(domain => domain.disposition === 'owner_pending')) return false;
  if (
    record.domains.some(
      domain =>
        domain.semanticOwner.status !== 'bound' || domain.validationOwner.status !== 'bound',
    )
  )
    return false;
  if (record.materialRules.some(rule => rule.primaryDomain.status === 'domain_pending'))
    return false;
  if (record.contracts.some(contract => contract.disposition !== 'accepted')) return false;
  return !record.contextMapEdges.some(
    edge =>
      edge.providedContract.status === 'contract_pending' ||
      edge.consumedContract.status === 'contract_pending' ||
      edge.translationBoundary.ownerDisposition.status === 'owner_pending',
  );
}

function semanticFindings(record, options = {}) {
  const findings = [];
  if (!VALIDATE_SCHEMA(record)) {
    for (const error of VALIDATE_SCHEMA.errors || []) {
      findings.push(
        finding(
          'schema',
          error.message || 'schema validation failed',
          `$${error.instancePath}`,
          'structural',
        ),
      );
    }
    return findings;
  }

  const expectedIntegrityDigest = computedDigest(record);
  if (record.integrity.digest !== expectedIntegrityDigest)
    findings.push(
      finding(
        'integrity_digest_mismatch',
        `integrity digest must equal ${expectedIntegrityDigest}`,
        '$.integrity.digest',
        'structural',
      ),
    );

  const identityCollections = [
    ['duplicate_domain', record.domains.map(item => item.domainId), '$.domains'],
    ['duplicate_contract', record.contracts.map(item => item.contractRef), '$.contracts'],
    ['duplicate_rule', record.materialRules.map(item => item.ruleId), '$.materialRules'],
    ['duplicate_edge', record.contextMapEdges.map(item => item.edgeRef), '$.contextMapEdges'],
    [
      'duplicate_binding',
      record.sourceSnapshot.artifactBindings.map(item => item.bindingId),
      '$.sourceSnapshot.artifactBindings',
    ],
    [
      'duplicate_limitation',
      record.limitationDefinitions.map(item => item.limitationRef),
      '$.limitationDefinitions',
    ],
  ];
  if (record.ownerPendingItems)
    identityCollections.push([
      'duplicate_owner_pending_item',
      record.ownerPendingItems.map(item => `${item.targetKind}:${item.targetRef}`),
      '$.ownerPendingItems',
    ]);
  if (record.defermentPolicyDefinitions)
    identityCollections.push([
      'duplicate_deferment_policy',
      record.defermentPolicyDefinitions.map(item => item.policyRef),
      '$.defermentPolicyDefinitions',
    ]);
  if (record.deferments)
    identityCollections.push([
      'duplicate_deferment',
      record.deferments.map(item => item.defermentRef),
      '$.deferments',
    ]);
  for (const [id, values, pointer] of identityCollections) {
    const repeated = duplicates(values);
    if (repeated.length)
      findings.push(finding(id, `identities must be unique: ${repeated.join(', ')}`, pointer));
  }

  const limitationRefs = new Set(record.limitationDefinitions.map(item => item.limitationRef));
  const inspectLimitations = (value, pointer = '$') => {
    if (Array.isArray(value)) {
      value.forEach((item, index) => inspectLimitations(item, `${pointer}.${index}`));
      return;
    }
    if (!value || typeof value !== 'object') return;
    for (const [key, item] of Object.entries(value)) {
      if (key === 'limitations' && Array.isArray(item)) {
        for (const ref of item) {
          if (!limitationRefs.has(ref))
            findings.push(
              finding(
                'orphan_limitation_ref',
                `${ref} must resolve through limitationDefinitions`,
                `${pointer}.limitations`,
              ),
            );
        }
      } else {
        inspectLimitations(item, `${pointer}.${key}`);
      }
    }
  };
  inspectLimitations(record);

  const domainIds = new Set(record.domains.map(domain => domain.domainId));
  if (JSON.stringify(sorted(domainIds)) !== JSON.stringify(EXPECTED_DOMAIN_IDS))
    findings.push(
      finding(
        'domain_population_mismatch',
        'IR must preserve the exact 14 catalog domain IDs',
        '$.domains',
      ),
    );
  if (
    JSON.stringify(sorted(record.namespaceFences.loopDomainIds)) !==
    JSON.stringify(EXPECTED_DOMAIN_IDS)
  )
    findings.push(
      finding(
        'domain_namespace_mismatch',
        'namespace fence must preserve the exact 14 catalog domain IDs',
        '$.namespaceFences.loopDomainIds',
      ),
    );

  const contractById = new Map(record.contracts.map(contract => [contract.contractRef, contract]));
  const contractIds = new Set(contractById.keys());
  const ruleIds = new Set(record.materialRules.map(rule => rule.ruleId));
  const edgeIds = new Set(record.contextMapEdges.map(edge => edge.edgeRef));
  const conflictIds = new Set(record.conflicts.map(conflict => conflict.conflictRef));
  const catalogTriggeredEdgeIds = record.contextMapEdges
    .filter(edge => edge.invalidationTriggerRefs.includes(CATALOG_EDGE_TRIGGER_REF))
    .map(edge => edge.edgeRef);
  if (JSON.stringify(sorted(catalogTriggeredEdgeIds)) !== JSON.stringify(sorted(edgeIds)))
    findings.push(
      finding(
        'catalog_edge_trigger_coverage_mismatch',
        `${CATALOG_EDGE_TRIGGER_REF} must directly invalidate every catalog edge candidate`,
        '$.contextMapEdges',
        'referential',
        [...edgeIds],
      ),
    );
  for (const [index, domain] of record.domains.entries()) {
    for (const contractRef of [...domain.providedContractRefs, ...domain.consumedContractRefs]) {
      if (!contractIds.has(contractRef))
        findings.push(
          finding('orphan_contract_ref', contractRef, `$.domains.${index}`, 'referential', [
            domain.domainId,
            contractRef,
          ]),
        );
    }
    for (const owner of [domain.semanticOwner, domain.validationOwner]) {
      if (
        owner.status === 'bound' &&
        FORBIDDEN_OWNER_PREFIXES.some(prefix => owner.ownerRef.toLowerCase().startsWith(prefix))
      )
        findings.push(
          finding(
            'forbidden_semantic_owner',
            `${owner.ownerRef} is an implementation or presentation role, not semantic ownership`,
            `$.domains.${index}`,
            'referential',
            [domain.domainId],
          ),
        );
    }
  }

  for (const [index, contract] of record.contracts.entries()) {
    for (const domainId of [...contract.providerDomainIds, ...contract.consumerDomainIds]) {
      if (!domainIds.has(domainId))
        findings.push(
          finding('orphan_contract_domain', domainId, `$.contracts.${index}`, 'referential', [
            contract.contractRef,
            domainId,
          ]),
        );
    }
  }

  for (const [index, rule] of record.materialRules.entries()) {
    const pointer = `$.materialRules.${index}`;
    if (rule.primaryDomain.status === 'bound' && !domainIds.has(rule.primaryDomain.domainId))
      findings.push(
        finding('orphan_primary_domain', rule.primaryDomain.domainId, pointer, 'referential', [
          rule.ruleId,
        ]),
      );
    const secondaryIds = rule.secondaryDomainRelations.map(relation => relation.domainId);
    for (const domainId of secondaryIds) {
      if (!domainIds.has(domainId))
        findings.push(
          finding('orphan_secondary_domain', domainId, pointer, 'referential', [rule.ruleId]),
        );
      if (rule.primaryDomain.status === 'bound' && domainId === rule.primaryDomain.domainId)
        findings.push(
          finding('secondary_matches_primary', domainId, pointer, 'referential', [
            rule.ruleId,
            domainId,
          ]),
        );
    }
    if (rule.secondaryDomainDisposition.status === 'complete') {
      if (
        JSON.stringify(sorted(secondaryIds)) !==
        JSON.stringify(sorted(rule.secondaryDomainDisposition.expectedDomainIds))
      )
        findings.push(
          finding(
            'hidden_secondary_domain',
            'secondary relations must exactly preserve the declared complete secondary-domain set',
            `${pointer}.secondaryDomainRelations`,
            'referential',
            [rule.ruleId, ...rule.secondaryDomainDisposition.expectedDomainIds],
          ),
        );
    }
    for (const contractRef of [...rule.providedContractRefs, ...rule.consumedContractRefs]) {
      if (!contractIds.has(contractRef))
        findings.push(
          finding('orphan_rule_contract', contractRef, pointer, 'referential', [
            rule.ruleId,
            contractRef,
          ]),
        );
    }
    for (const edgeRef of rule.contextMapEdgeRefs) {
      if (!edgeIds.has(edgeRef))
        findings.push(
          finding('orphan_rule_edge', edgeRef, pointer, 'referential', [rule.ruleId, edgeRef]),
        );
    }
    for (const conflictRef of rule.conflictRefs) {
      if (!conflictIds.has(conflictRef))
        findings.push(
          finding('orphan_rule_conflict', conflictRef, pointer, 'referential', [
            rule.ruleId,
            conflictRef,
          ]),
        );
    }
    if (
      rule.ownerDisposition.status === 'bound' &&
      FORBIDDEN_OWNER_PREFIXES.some(prefix =>
        rule.ownerDisposition.ownerRef.toLowerCase().startsWith(prefix),
      )
    )
      findings.push(
        finding(
          'forbidden_semantic_owner',
          rule.ownerDisposition.ownerRef,
          pointer,
          'referential',
          [rule.ruleId],
        ),
      );
  }

  for (const [index, edge] of record.contextMapEdges.entries()) {
    const pointer = `$.contextMapEdges.${index}`;
    if (!domainIds.has(edge.sourceDomainId) || !domainIds.has(edge.targetDomainId))
      findings.push(
        finding(
          'orphan_edge_domain',
          'edge endpoint must resolve to a Loop domain',
          pointer,
          'referential',
          [edge.edgeRef],
        ),
      );
    if (edge.sourceDomainId === edge.targetDomainId)
      findings.push(
        finding('self_edge', 'context-map self edges are invalid', pointer, 'referential', [
          edge.edgeRef,
        ]),
      );
    if (
      edge.compatibilityTuple.from !== edge.sourceDomainId ||
      edge.compatibilityTuple.to !== edge.targetDomainId
    )
      findings.push(
        finding(
          'edge_compatibility_direction_mismatch',
          'compatibility tuple endpoints must match the normalized edge',
          pointer,
          'referential',
          [edge.edgeRef],
        ),
      );
    for (const disposition of [edge.providedContract, edge.consumedContract]) {
      if (disposition.status === 'bound' && !contractIds.has(disposition.contractRef))
        findings.push(
          finding('orphan_edge_contract', disposition.contractRef, pointer, 'referential', [
            edge.edgeRef,
            disposition.contractRef,
          ]),
        );
    }
    for (const ruleRef of edge.ruleRefs) {
      if (!ruleIds.has(ruleRef))
        findings.push(
          finding('orphan_edge_rule', ruleRef, pointer, 'referential', [edge.edgeRef, ruleRef]),
        );
    }
    const translation = edge.translationBoundary;
    if (translation.kind === 'none' && translation.ownerDisposition.status !== 'not_applicable')
      findings.push(
        finding(
          'translation_owner_invalid',
          'a none translation boundary must be explicitly not_applicable',
          `${pointer}.translationBoundary`,
          'referential',
          [edge.edgeRef],
        ),
      );
    if (translation.kind !== 'none' && translation.ownerDisposition.status === 'not_applicable')
      findings.push(
        finding(
          'translation_owner_invalid',
          'translation or anti-corruption boundaries require bound or owner_pending ownership',
          `${pointer}.translationBoundary`,
          'referential',
          [edge.edgeRef],
        ),
      );
    if (
      translation.ownerDisposition.status === 'bound' &&
      FORBIDDEN_OWNER_PREFIXES.some(prefix =>
        translation.ownerDisposition.ownerRef.toLowerCase().startsWith(prefix),
      )
    )
      findings.push(
        finding(
          'forbidden_translation_owner',
          translation.ownerDisposition.ownerRef,
          `${pointer}.translationBoundary`,
          'referential',
          [edge.edgeRef],
        ),
      );
    const providerDomainIds =
      edge.direction === 'reciprocal'
        ? [edge.sourceDomainId, edge.targetDomainId]
        : [edge.direction === 'target_to_source' ? edge.targetDomainId : edge.sourceDomainId];
    const consumerDomainIds =
      edge.direction === 'reciprocal'
        ? [edge.sourceDomainId, edge.targetDomainId]
        : [edge.direction === 'target_to_source' ? edge.sourceDomainId : edge.targetDomainId];
    const directionalContracts = [edge.providedContract, edge.consumedContract]
      .filter(disposition => disposition.status === 'bound')
      .map(disposition => contractById.get(disposition.contractRef))
      .filter(Boolean);
    if (
      directionalContracts.some(
        contract =>
          providerDomainIds.some(domainId => !contract.providerDomainIds.includes(domainId)) ||
          consumerDomainIds.some(domainId => !contract.consumerDomainIds.includes(domainId)),
      )
    )
      findings.push(
        finding(
          'contract_direction_mismatch',
          'each bound provided or consumed contract must bind every directional provider and consumer endpoint',
          pointer,
          'referential',
          [edge.edgeRef, ...directionalContracts.map(contract => contract.contractRef)],
        ),
      );
  }

  const observedRuleSetDigest = ruleSetDigest(record);
  if (observedRuleSetDigest !== EXPECTED_RULE_SET_DIGEST)
    findings.push(
      finding(
        'material_rule_population_mismatch',
        'IR must preserve the exact Phase 00 material-rule identities and source locations',
        '$.materialRules',
      ),
    );
  if (
    record.sourceSnapshot.materialRuleCandidateBinding.candidateSetDigest !==
      EXPECTED_RULE_SET_DIGEST ||
    record.sourceSnapshot.materialRuleCandidateBinding.candidateSetDigest !== observedRuleSetDigest
  )
    findings.push(
      finding(
        'material_rule_binding_mismatch',
        `candidateSetDigest must equal ${EXPECTED_RULE_SET_DIGEST}`,
        '$.sourceSnapshot.materialRuleCandidateBinding',
      ),
    );
  const observedEdgeSetDigest = edgeSetDigest(record);
  if (observedEdgeSetDigest !== EXPECTED_EDGE_SET_DIGEST)
    findings.push(
      finding(
        'edge_population_mismatch',
        'IR must preserve the exact 13 catalog edge tuples',
        '$.contextMapEdges',
      ),
    );
  if (
    record.sourceSnapshot.edgeCandidateBinding.candidateSetDigest !== EXPECTED_EDGE_SET_DIGEST ||
    record.sourceSnapshot.edgeCandidateBinding.candidateSetDigest !== observedEdgeSetDigest
  )
    findings.push(
      finding(
        'edge_binding_mismatch',
        `candidateSetDigest must equal ${EXPECTED_EDGE_SET_DIGEST}`,
        '$.sourceSnapshot.edgeCandidateBinding',
      ),
    );

  const expectedIndexes = buildIndexes(record, {
    adjacency:
      record.qualificationStage === 'proposed_candidate' ? options.getAdjacency?.() : undefined,
    onSemanticAdjacencyConstructed: options.onSemanticAdjacencyConstructed,
  });
  if (record.qualificationStage === 'proposed_candidate') {
    const expectedProjection = buildIndexProjection(record, expectedIndexes);
    if (record.indexes)
      findings.push(
        finding(
          'copied_candidate_indexes',
          'proposed candidates derive high-cardinality indexes on demand',
          '$.indexes',
          'index',
        ),
      );
    if (JSON.stringify(record.indexProjection) !== JSON.stringify(expectedProjection))
      findings.push(
        finding(
          'compact_index_projection_drift',
          'compact index count, row/ref/byte observations, and digest must match the deterministic on-demand projection',
          '$.indexProjection',
          'index',
        ),
      );
  } else if (JSON.stringify(record.indexes) !== JSON.stringify(expectedIndexes)) {
    findings.push(
      finding(
        'index_drift',
        'forward, reverse, adjacency, and source invalidation indexes must equal the deterministic projection',
        '$.indexes',
        'index',
      ),
    );
  }

  const caches = { bytes: new Map(), commits: new Set(), documents: new Map() };
  const bindingById = new Map(
    record.sourceSnapshot.artifactBindings.map(binding => [binding.bindingId, binding]),
  );
  for (const [bindingId, sourceRef] of REQUIRED_BINDINGS) {
    const binding = bindingById.get(bindingId);
    if (!binding || binding.sourceRef !== sourceRef)
      findings.push(
        finding(
          'required_binding_missing',
          `${bindingId} must bind ${sourceRef}`,
          '$.sourceSnapshot.artifactBindings',
          'freshness',
        ),
      );
  }
  for (const [index, binding] of record.sourceSnapshot.artifactBindings.entries()) {
    const pointer = `$.sourceSnapshot.artifactBindings.${index}`;
    let observed;
    try {
      observed = bindingDigest(binding, record.sourceSnapshot.repositoryCommit, caches);
    } catch (error) {
      findings.push(
        finding(
          error?.findingId || 'binding_unavailable',
          error instanceof Error ? error.message : String(error),
          pointer,
          'freshness',
        ),
      );
      continue;
    }
    if (binding.freshnessDisposition === 'current' && observed !== binding.digest)
      findings.push(
        finding(
          'stale_digest',
          `current binding digest must equal ${observed}`,
          `${pointer}.digest`,
          'freshness',
          [binding.bindingId],
        ),
      );
  }
  if (record.sourceSnapshot.repositoryCommit !== EXPECTED_COMMIT)
    findings.push(
      finding(
        'source_commit_mismatch',
        `repositoryCommit must equal ${EXPECTED_COMMIT}`,
        '$.sourceSnapshot.repositoryCommit',
        'freshness',
      ),
    );
  if (record.sourceSnapshot.repositoryTree !== EXPECTED_TREE)
    findings.push(
      finding(
        'source_tree_mismatch',
        `repositoryTree must equal ${EXPECTED_TREE}`,
        '$.sourceSnapshot.repositoryTree',
        'freshness',
      ),
    );
  if (record.phaseBinding.predecessorTransitionDigest !== EXPECTED_PHASE_00_DIGEST)
    findings.push(
      finding(
        'predecessor_digest_mismatch',
        `predecessorTransitionDigest must equal ${EXPECTED_PHASE_00_DIGEST}`,
        '$.phaseBinding.predecessorTransitionDigest',
        'freshness',
      ),
    );

  if (record.qualificationStage === 'proposed_candidate') {
    const requiredCandidateFields = [
      'externalEvidenceEnvelope',
      'deferments',
      'defermentPolicyDefinitions',
      'indexProjection',
      'optimizationMeasurements',
      'populationDigests',
      'observedBaselines',
      'phase10Consumption',
      'requirementDispositions',
    ];
    for (const field of requiredCandidateFields) {
      if (record[field] === undefined)
        findings.push(
          finding(
            'candidate_field_missing',
            `${field} is required for a proposed candidate`,
            `$.${field}`,
            'structural',
          ),
        );
    }
    if (record.externalEvidenceEnvelope && record.deferments && record.populationDigests) {
      const expectedEvidence = new Map([
        ['external-evidence:phase00-final-inventory', EXPECTED_PHASE_00_INVENTORY_DIGEST],
        ['external-evidence:phase00-completed-transition', EXPECTED_PHASE_00_DIGEST],
        [
          'external-evidence:phase05-first-stage-authorization',
          EXPECTED_PHASE_05_AUTHORIZATION_DIGEST,
        ],
        [
          'external-evidence:phase05-authorization-reassessment',
          EXPECTED_PHASE_05_REASSESSMENT_DIGEST,
        ],
        ['external-evidence:phase05-executing-transition', EXPECTED_PHASE_05_TRANSITION_DIGEST],
      ]);
      const evidenceBindings = new Map(
        record.externalEvidenceEnvelope.bindings.map(binding => [binding.evidenceRef, binding]),
      );
      for (const [evidenceRef, digest] of expectedEvidence) {
        if (evidenceBindings.get(evidenceRef)?.digest !== digest)
          findings.push(
            finding(
              'external_evidence_binding_mismatch',
              `${evidenceRef} must bind ${digest}`,
              '$.externalEvidenceEnvelope.bindings',
              'freshness',
              [evidenceRef],
            ),
          );
      }
      for (const [evidenceRef, observed] of options.externalEvidence || []) {
        const binding = evidenceBindings.get(evidenceRef);
        if (!binding)
          findings.push(
            finding(
              'external_evidence_unexpected',
              `${evidenceRef} is not declared by the candidate`,
              '$.externalEvidenceEnvelope.bindings',
              'freshness',
              [evidenceRef],
            ),
          );
        else if (sha256(observed.bytes) !== binding.digest)
          findings.push(
            finding(
              'external_evidence_digest_mismatch',
              `${evidenceRef} readback does not match its digest-only binding`,
              '$.externalEvidenceEnvelope.bindings',
              'freshness',
              [evidenceRef],
            ),
          );
      }

      const defermentByRef = new Map(
        record.deferments.map(deferment => [deferment.defermentRef, deferment]),
      );
      const defermentPolicyRefs = new Set(
        record.defermentPolicyDefinitions.map(policy => policy.policyRef),
      );
      for (const deferment of record.deferments) {
        if (!defermentPolicyRefs.has(deferment.policyRef))
          findings.push(
            finding(
              'deferment_policy_missing',
              `${deferment.policyRef} must resolve through defermentPolicyDefinitions`,
              '$.deferments',
              'referential',
              [deferment.defermentRef],
            ),
          );
      }
      const requireDeferment = (target, targetKind, aspects) => {
        const refs = target.defermentRefs || [];
        if (refs.length !== 1 || !defermentByRef.has(refs[0])) {
          findings.push(
            finding(
              'target_deferment_missing',
              'each unresolved candidate target must resolve exactly one proposed deferment',
              '$.deferments',
              'referential',
              [target.domainId || target.ruleId || target.edgeRef],
            ),
          );
          return;
        }
        const deferment = defermentByRef.get(refs[0]);
        const targetRef = target.domainId || target.ruleId || target.edgeRef;
        if (deferment.targetKind !== targetKind || deferment.targetRef !== targetRef)
          findings.push(
            finding(
              'target_deferment_mismatch',
              'deferment target identity must match its exact domain, rule, or edge',
              '$.deferments',
              'referential',
              [targetRef, deferment.defermentRef],
            ),
          );
        const missing = aspects.filter(aspect => !deferment.aspects.includes(aspect));
        if (missing.length)
          findings.push(
            finding(
              'target_deferment_incomplete',
              `deferment is missing unresolved aspects: ${missing.join(', ')}`,
              '$.deferments',
              'referential',
              [targetRef, deferment.defermentRef],
            ),
          );
      };
      for (const domain of record.domains) {
        if (domain.semanticOwner.ownerRef !== 'owner:loop-architecture')
          findings.push(
            finding(
              'authorized_domain_owner_mismatch',
              'the candidate common semantic owner must be owner:loop-architecture',
              '$.domains',
              'referential',
              [domain.domainId],
            ),
          );
        requireDeferment(domain, 'domain', [
          'change_triggers',
          'consumed_contracts',
          'invariants',
          'non_responsibilities',
          'provided_contracts',
          'ubiquitous_language',
          'validation_owner',
        ]);
      }
      const inventoryEvidence = options.externalEvidence?.get(
        'external-evidence:phase00-final-inventory',
      );
      let inventoryById;
      if (inventoryEvidence) {
        try {
          const inventory = JSON.parse(inventoryEvidence.bytes.toString('utf8'));
          inventoryById = new Map(
            inventory.materialRuleCandidates.map(candidate => [candidate.candidateId, candidate]),
          );
        } catch (error) {
          findings.push(
            finding(
              'external_inventory_invalid',
              error instanceof Error ? error.message : String(error),
              '$.externalEvidenceEnvelope',
              'freshness',
            ),
          );
        }
      }
      for (const rule of record.materialRules) {
        const unresolved = [
          'consumed_contracts',
          'context_map_edges',
          'delivery_paths',
          'enforcement',
          'provided_contracts',
          'runtime_consumers',
          'secondary_domains',
          'semantic_owner',
        ];
        if (rule.primaryDomain.status === 'domain_pending') unresolved.push('primary_domain');
        requireDeferment(rule, 'rule', unresolved);
        const sourceCandidate = inventoryById?.get(rule.ruleId);
        if (
          sourceCandidate &&
          (sourceCandidate.ruleKind !== rule.sourceSemanticIdentity?.kind ||
            sourceCandidate.declaredId !== rule.sourceSemanticIdentity?.value ||
            proposedPrimaryDomain(sourceCandidate) !==
              (rule.primaryDomain.status === 'bound' ? rule.primaryDomain.domainId : null))
        )
          findings.push(
            finding(
              'rule_semantic_evidence_mismatch',
              'rule semantic identity or proposed primary domain differs from the exact Phase 00 evidence',
              '$.materialRules',
              'referential',
              [rule.ruleId],
            ),
          );
      }
      for (const edge of record.contextMapEdges) {
        requireDeferment(edge, 'edge', [
          'consumed_contract',
          'provided_contract',
          'rule_mapping',
          'translation_identity',
          'translation_owner',
        ]);
        if (
          edge.providedContract.status !== 'contract_pending' ||
          edge.consumedContract.status !== 'contract_pending' ||
          edge.translationBoundary.kind !== 'pending' ||
          edge.translationBoundary.ownerDisposition.status !== 'owner_pending'
        )
          findings.push(
            finding(
              'edge_deferment_boundary_mismatch',
              'unresolved edge contracts and translation identity must remain pending',
              '$.contextMapEdges',
              'referential',
              [edge.edgeRef],
            ),
          );
      }
      const expectedPopulationDigests = populationDigests(record);
      if (JSON.stringify(record.populationDigests) !== JSON.stringify(expectedPopulationDigests))
        findings.push(
          finding(
            'population_disposition_digest_mismatch',
            'population and disposition digests must match the canonical candidate sets',
            '$.populationDigests',
            'structural',
          ),
        );
      const allDefermentRefs = record.deferments.map(item => item.defermentRef).sort();
      const expectedDefermentSetDigest = setDigest(allDefermentRefs);
      if (
        record.phase10Consumption?.unresolvedDefermentCount !== allDefermentRefs.length ||
        record.phase10Consumption?.unresolvedDefermentSetDigest !== expectedDefermentSetDigest
      )
        findings.push(
          finding(
            'phase10_deferment_set_mismatch',
            'Phase 10 consumption must remain blocked on the exact deferment count and set digest',
            '$.phase10Consumption',
            'referential',
            allDefermentRefs,
          ),
        );
      const expectedMeasurements = optimizationMeasurements(record, options.sourceText, {
        acceptedCandidate: isAcceptedCandidate(record, options.sourceText),
      });
      if (JSON.stringify(record.optimizationMeasurements) !== JSON.stringify(expectedMeasurements))
        findings.push(
          finding(
            'optimization_measurement_drift',
            'optimization accounting must equal the exact observed baseline, candidate, fan-out, shifted-cost, and maintenance measurements',
            '$.optimizationMeasurements',
            'structural',
          ),
        );
      if (options.sourceText && sha256(options.sourceText) !== EXPECTED_CANDIDATE_RAW_DIGEST)
        findings.push(
          finding(
            'candidate_raw_digest_mismatch',
            `final repository-formatted bytes must hash to ${EXPECTED_CANDIDATE_RAW_DIGEST}`,
            '$',
            'structural',
          ),
        );
      if (
        JSON.stringify(record.requirementDispositions?.map(item => item.requirementId)) !==
        JSON.stringify(['P-EWO-011', 'P-EWO-012'])
      )
        findings.push(
          finding(
            'phase_requirement_disposition_mismatch',
            'candidate must retain ordered report-only P-EWO-011 and P-EWO-012 dispositions',
            '$.requirementDispositions',
            'referential',
          ),
        );
      for (const [pointer, values, key] of [
        ['$.domains', record.domains, 'domainId'],
        ['$.materialRules', record.materialRules, 'ruleId'],
        ['$.contextMapEdges', record.contextMapEdges, 'edgeRef'],
        ['$.deferments', record.deferments, 'defermentRef'],
      ]) {
        const identities = values.map(value => value[key]);
        if (JSON.stringify(identities) !== JSON.stringify([...identities].sort()))
          findings.push(
            finding(
              'candidate_order_nondeterministic',
              `${pointer} must use stable identity order`,
              pointer,
              'structural',
              identities,
            ),
          );
      }
    }
  }

  findings.push(...inspectPrivacy(record));
  return findings;
}

function reportFromRecord(record, extraFindings = [], options = {}) {
  const sourceText =
    options.sourceText ??
    (record.qualificationStage === 'proposed_candidate'
      ? repositoryFormattedRecordText(record)
      : undefined);
  let adjacency;
  const getAdjacency = () => {
    if (!adjacency)
      adjacency = semanticImpactGraph(record, {
        onConstructed: options.onSemanticAdjacencyConstructed,
      });
    return adjacency;
  };
  const findings = [
    ...extraFindings,
    ...semanticFindings(record, {
      getAdjacency,
      externalEvidence: options.externalEvidence,
      sourceText,
    }),
  ];
  const changedIds = options.changedIds || [];
  if (changedIds.length) {
    const unknownChangedIds = sorted(changedIds).filter(
      identifier => !getAdjacency().has(identifier),
    );
    if (unknownChangedIds.length)
      findings.push(
        finding(
          'changed_id_unavailable',
          `changed IDs do not resolve to the semantic graph: ${unknownChangedIds.join(', ')}`,
          '$.changedIds',
          'referential',
          unknownChangedIds,
        ),
      );
  }
  const structuralValidity = !findings.some(item => item.category === 'structural');
  const referentialValidity = !findings.some(item =>
    ['referential', 'index', 'privacy'].includes(item.category),
  );
  const freshness =
    !findings.some(item => item.category === 'freshness') &&
    record.sourceSnapshot?.artifactBindings?.every(
      binding => binding.freshnessDisposition === 'current',
    );
  const axes = { structuralValidity, referentialValidity, freshness };
  const ready =
    structuralValidity && referentialValidity && freshness && qualificationReady(record, axes);
  const expectedValidation = {
    structuralValidity,
    referentialValidity,
    freshness,
    qualificationReady: ready,
    semanticAcceptance: 'required_external',
  };
  let claimsMatch = true;
  if (
    JSON.stringify(canonicalize(record.validation)) !==
    JSON.stringify(canonicalize(expectedValidation))
  ) {
    claimsMatch = false;
    findings.push(
      finding(
        'validation_claim_mismatch',
        `validation must equal ${JSON.stringify(expectedValidation)}`,
        '$.validation',
        'claim',
      ),
    );
  }
  const allFindings = findings.sort((left, right) =>
    `${left.pointer}:${left.id}:${left.reason}`.localeCompare(
      `${right.pointer}:${right.id}:${right.reason}`,
    ),
  );
  const affectedIds = changedIds.length ? impactClosure(record, changedIds, getAdjacency()) : [];
  const scopedFindings = changedIds.length
    ? allFindings.filter(
        item =>
          item.relatedIds.length === 0 || item.relatedIds.some(id => affectedIds.includes(id)),
      )
    : allFindings;
  return {
    kind: 'architecture-domain-semantic-ir-check-report/v1',
    status: 'report_only',
    authorityEffect: 'none',
    mode: changedIds.length ? 'change_scoped' : 'full',
    changedIds: sorted(changedIds),
    affectedIds,
    structuralValidity,
    referentialValidity,
    freshness,
    qualificationReady: ready,
    semanticAcceptance: 'required_external',
    externalEvidenceReadback:
      record.qualificationStage === 'proposed_candidate'
        ? options.externalEvidence?.size
          ? options.externalEvidence.size === record.externalEvidenceEnvelope.bindings.length
            ? 'verified_supplied_bindings'
            : 'partial_supplied_bindings'
          : 'not_requested'
        : 'not_applicable',
    populationDigests:
      record.qualificationStage === 'proposed_candidate' ? populationDigests(record) : null,
    candidateByteBinding:
      record.qualificationStage === 'proposed_candidate' && sourceText
        ? candidateByteBinding(record, sourceText)
        : null,
    acceptedAsEvidence: structuralValidity && referentialValidity && freshness && claimsMatch,
    findings: scopedFindings,
  };
}

function reportFromText(text, options = {}) {
  const duplicateKeys = duplicateJsonKeys(text);
  let record;
  try {
    record = JSON.parse(text);
  } catch (error) {
    return {
      kind: 'architecture-domain-semantic-ir-check-report/v1',
      status: 'report_only',
      authorityEffect: 'none',
      mode: options.changedIds?.length ? 'change_scoped' : 'full',
      changedIds: sorted(options.changedIds || []),
      affectedIds: [],
      structuralValidity: false,
      referentialValidity: false,
      freshness: false,
      qualificationReady: false,
      semanticAcceptance: 'required_external',
      acceptedAsEvidence: false,
      findings: [
        finding(
          'invalid_json',
          error instanceof Error ? error.message : String(error),
          '$',
          'structural',
        ),
      ],
    };
  }
  const duplicateFindings = duplicateKeys.map(key =>
    finding(
      'duplicate_json_key',
      `duplicate JSON object key before schema validation: ${key}`,
      '$',
      'structural',
    ),
  );
  return reportFromRecord(record, duplicateFindings, { ...options, sourceText: text });
}

function main(argv) {
  const pretty = argv.includes('--pretty');
  const digestOnly = argv.includes('--digest-only');
  const printIndexes = argv.includes('--print-indexes');
  const printCandidateBinding = argv.includes('--print-candidate-binding');
  const generateCandidate = argv.includes('--generate-candidate');
  const changedIds = [];
  const positional = [];
  const externalEvidencePaths = new Map();
  let inventoryPath;
  let outputPath;
  let baselinePath = path.join(
    PACKAGE,
    'examples/artifact-architecture-domain-semantic-ir.example.json',
  );
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    if (argument === '--changed-id') {
      changedIds.push(argv[index + 1]);
      index += 1;
    } else if (argument === '--external-evidence') {
      const binding = argv[index + 1] || '';
      const separator = binding.indexOf('=');
      if (separator <= 0) {
        process.stderr.write('--external-evidence requires <evidence-ref>=<path>\n');
        return 2;
      }
      externalEvidencePaths.set(binding.slice(0, separator), binding.slice(separator + 1));
      index += 1;
    } else if (argument === '--inventory') {
      inventoryPath = argv[index + 1];
      index += 1;
    } else if (argument === '--output') {
      outputPath = argv[index + 1];
      index += 1;
    } else if (argument === '--baseline') {
      baselinePath = argv[index + 1];
      index += 1;
    } else if (!argument.startsWith('--')) {
      positional.push(argument);
    }
  }
  if (generateCandidate) {
    if (!inventoryPath || !outputPath || positional.length) {
      process.stderr.write(
        'usage: check_architecture_domain_semantic_ir.cjs --generate-candidate --inventory <phase00-inventory.json> --output <candidate.json> [--baseline <pending-baseline.json>]\n',
      );
      return 2;
    }
    const baseline = JSON.parse(fs.readFileSync(path.resolve(baselinePath), 'utf8'));
    const inventoryBytes = fs.readFileSync(path.resolve(inventoryPath));
    if (sha256(inventoryBytes) !== EXPECTED_PHASE_00_INVENTORY_DIGEST) {
      process.stderr.write('Phase 00 inventory digest does not match the authorized snapshot\n');
      return 2;
    }
    const inventory = JSON.parse(inventoryBytes.toString('utf8'));
    const generated = generateCandidateText(baseline, inventory);
    fs.writeFileSync(path.resolve(outputPath), generated.text);
    process.stdout.write(`${generated.record.integrity.digest}\n`);
    return 0;
  }
  if (positional.length !== 1) {
    process.stderr.write(
      'usage: check_architecture_domain_semantic_ir.cjs [--pretty|--digest-only|--print-indexes] [--changed-id <id>] [--external-evidence <evidence-ref>=<path>] <semantic-ir.json>\n',
    );
    return 2;
  }
  const text = fs.readFileSync(path.resolve(positional[0]), 'utf8');
  const record = JSON.parse(text);
  if (printCandidateBinding) {
    process.stdout.write(
      `${JSON.stringify(candidateByteBinding(record, text), null, pretty ? 2 : 0)}\n`,
    );
    return 0;
  }
  if (digestOnly) {
    process.stdout.write(`${computedDigest(record)}\n`);
    return 0;
  }
  if (printIndexes) {
    process.stdout.write(`${JSON.stringify(buildIndexes(record), null, pretty ? 2 : 0)}\n`);
    return 0;
  }
  const externalEvidence = new Map(
    [...externalEvidencePaths].map(([evidenceRef, file]) => [
      evidenceRef,
      { bytes: fs.readFileSync(path.resolve(file)) },
    ]),
  );
  const report = reportFromText(text, { changedIds, externalEvidence });
  process.stdout.write(`${JSON.stringify(report, null, pretty ? 2 : 0)}\n`);
  return report.acceptedAsEvidence ? 0 : 1;
}

if (require.main === module) process.exitCode = main(process.argv.slice(2));

module.exports = {
  CATALOG,
  EXPECTED_DOMAIN_IDS,
  buildIndexProjection,
  buildIndexes,
  candidateByteBinding,
  candidateFromInventory,
  computedDigest,
  derivedOwnerPendingItems,
  duplicateJsonKeys,
  generateCandidateText,
  impactClosure,
  populationDigests,
  proposedPrimaryDomain,
  reportFromRecord,
  reportFromText,
  repositoryFormatJsonText,
  resolvedDeferments,
  ruleSetDigest,
  semanticFindings,
};
