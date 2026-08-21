#!/usr/bin/env node
'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const Ajv2020 = require('ajv/dist/2020').default;

const PACKAGE = path.resolve(__dirname, '..');
const REPOSITORY_ROOT = path.resolve(PACKAGE, '../../../..');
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
    semanticAdjacency(record, {
      onConstructed: options.onSemanticAdjacencyConstructed,
    });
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

function impactClosure(record, changedIds, adjacency = semanticAdjacency(record)) {
  const queue = sorted(changedIds);
  const visited = new Set();
  while (queue.length) {
    const current = queue.shift();
    if (visited.has(current)) continue;
    visited.add(current);
    for (const adjacent of sorted(adjacency.get(current) || [])) {
      if (!visited.has(adjacent)) queue.push(adjacent);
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

function bindingDigest(binding, caches) {
  const absolute = path.resolve(REPOSITORY_ROOT, binding.sourceRef);
  if (!absolute.startsWith(path.resolve(REPOSITORY_ROOT, 'artifacts') + path.sep)) return null;
  if (!caches.bytes.has(absolute)) caches.bytes.set(absolute, fs.readFileSync(absolute));
  const bytes = caches.bytes.get(absolute);
  if (binding.digestKind === 'raw_sha256') return sha256(bytes);
  if (!caches.documents.has(absolute))
    caches.documents.set(absolute, JSON.parse(bytes.toString('utf8')));
  return computedDigest(caches.documents.get(absolute));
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

function qualificationReady(record, axes) {
  if (!axes.structuralValidity || !axes.referentialValidity || !axes.freshness) return false;
  if (
    record.sourceSnapshot.materialRuleCandidateBinding.disposition === 'unavailable' ||
    record.sourceSnapshot.edgeCandidateBinding.disposition === 'unqualified'
  )
    return false;
  if (record.conflicts.length || record.ownerPendingItems.length) return false;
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
      'duplicate_owner_pending_item',
      record.ownerPendingItems.map(item => `${item.targetKind}:${item.targetRef}`),
      '$.ownerPendingItems',
    ],
    [
      'duplicate_limitation',
      record.limitationDefinitions.map(item => item.limitationRef),
      '$.limitationDefinitions',
    ],
  ];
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
    adjacency: options.getAdjacency?.(),
    onSemanticAdjacencyConstructed: options.onSemanticAdjacencyConstructed,
  });
  if (JSON.stringify(record.indexes) !== JSON.stringify(expectedIndexes))
    findings.push(
      finding(
        'index_drift',
        'forward, reverse, adjacency, and source invalidation indexes must equal the deterministic projection',
        '$.indexes',
        'index',
      ),
    );

  const caches = { bytes: new Map(), documents: new Map() };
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
      observed = bindingDigest(binding, caches);
    } catch (error) {
      findings.push(
        finding(
          'binding_unavailable',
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

  findings.push(...inspectPrivacy(record));
  return findings;
}

function reportFromRecord(record, extraFindings = [], options = {}) {
  let adjacency;
  const getAdjacency = () => {
    if (!adjacency)
      adjacency = semanticAdjacency(record, {
        onConstructed: options.onSemanticAdjacencyConstructed,
      });
    return adjacency;
  };
  const findings = [...extraFindings, ...semanticFindings(record, { getAdjacency })];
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
  return reportFromRecord(record, duplicateFindings, options);
}

function main(argv) {
  const pretty = argv.includes('--pretty');
  const digestOnly = argv.includes('--digest-only');
  const printIndexes = argv.includes('--print-indexes');
  const changedIds = [];
  const positional = [];
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    if (argument === '--changed-id') {
      changedIds.push(argv[index + 1]);
      index += 1;
    } else if (!argument.startsWith('--')) {
      positional.push(argument);
    }
  }
  if (positional.length !== 1) {
    process.stderr.write(
      'usage: check_architecture_domain_semantic_ir.cjs [--pretty|--digest-only|--print-indexes] [--changed-id <id>] <semantic-ir.json>\n',
    );
    return 2;
  }
  const text = fs.readFileSync(path.resolve(positional[0]), 'utf8');
  const record = JSON.parse(text);
  if (digestOnly) {
    process.stdout.write(`${computedDigest(record)}\n`);
    return 0;
  }
  if (printIndexes) {
    process.stdout.write(`${JSON.stringify(buildIndexes(record), null, pretty ? 2 : 0)}\n`);
    return 0;
  }
  const report = reportFromText(text, { changedIds });
  process.stdout.write(`${JSON.stringify(report, null, pretty ? 2 : 0)}\n`);
  return report.acceptedAsEvidence ? 0 : 1;
}

if (require.main === module) process.exitCode = main(process.argv.slice(2));

module.exports = {
  CATALOG,
  EXPECTED_DOMAIN_IDS,
  buildIndexes,
  computedDigest,
  duplicateJsonKeys,
  impactClosure,
  reportFromRecord,
  reportFromText,
  ruleSetDigest,
  semanticFindings,
};
