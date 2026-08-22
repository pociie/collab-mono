#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const {
  REPOSITORY_ROOT,
  CANDIDATE_PATH,
  PROPERTY_PATH,
  buildArtifacts,
  validateCandidate,
  canonical,
  closureByAdjacency,
  closureByScan,
} = require('./operation_order_lifecycle_model.cjs');

const candidate = JSON.parse(fs.readFileSync(path.join(REPOSITORY_ROOT, CANDIDATE_PATH), 'utf8'));
const propertyCatalog = JSON.parse(
  fs.readFileSync(path.join(REPOSITORY_ROOT, PROPERTY_PATH), 'utf8'),
);
const fixtures = JSON.parse(
  fs.readFileSync(
    path.join(
      REPOSITORY_ROOT,
      'artifacts/loop-architecture/package/operation-order-lifecycle-contract/fixtures/adversarial-fixtures.json',
    ),
    'utf8',
  ),
).fixtures;

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function mutate(base, mutation) {
  const value = clone(base);
  if (mutation === 'add_hard_cycle') {
    value.operationGraph.edges.push({
      edgeId: 'edge:hard:adversarial-cycle',
      type: 'hard',
      from: 'node:observation:joined-outcome',
      to: 'node:intake:current-facts',
      bindingRef: 'binding:lifecycle-to-observation',
      claimRefs: ['claim:minimum-operation-chain'],
      authorityEffect: 'none',
    });
  } else if (mutation === 'add_preliminary_execution_bypass') {
    value.operationGraph.edges.push({
      edgeId: 'edge:hard:adversarial-preliminary-bypass',
      type: 'hard',
      from: 'node:routing:preliminary-hypothesis',
      to: 'node:execution:materialization',
      bindingRef: 'binding:same:routing',
      claimRefs: ['claim:preliminary-not-effective'],
      authorityEffect: 'none',
    });
  } else if (mutation === 'add_preflight_execution_bypass') {
    value.operationGraph.edges.push({
      edgeId: 'edge:hard:adversarial-admission-bypass',
      type: 'hard',
      from: 'node:preflight:worktree-tool',
      to: 'node:execution:materialization',
      bindingRef: value.operationGraph.edges.find(
        item => item.edgeId === 'edge:hard:preflight-to-admission',
      ).bindingRef,
      claimRefs: ['claim:minimum-operation-chain'],
      authorityEffect: 'none',
    });
  } else if (mutation === 'conflate_context_and_operation_types') {
    value.contextMapBoundary.contextMapObjectType =
      value.contextMapBoundary.operationGraphObjectType;
  } else if (mutation === 'remove_translation_binding') {
    delete value.sharedDefinitions.bindingDefinitions[0].translation;
  } else if (mutation === 'collapse_lifecycle_axes') {
    value.lifecycle.collapsePolicy = 'single_shared_state_enum';
  } else if (mutation === 'bypass_deprecated_root_cutover') {
    value.deprecatedRootProtocol.orderedNodeRefs.splice(2, 1);
  } else if (mutation === 'truncate_affected_closure') {
    value.invalidation.triggers[0].affectedNodeRefs.pop();
  } else throw new Error(`unknown mutation: ${mutation}`);
  return value;
}

test('tracked artifacts are generated deterministically', async () => {
  const built = await buildArtifacts();
  assert.equal(
    fs.readFileSync(path.join(REPOSITORY_ROOT, CANDIDATE_PATH), 'utf8'),
    built.candidateText,
  );
  assert.equal(
    fs.readFileSync(path.join(REPOSITORY_ROOT, PROPERTY_PATH), 'utf8'),
    built.semanticsText,
  );
});

test('candidate is structurally valid while predecessor gaps remain typed blocking findings', () => {
  assert.deepEqual(validateCandidate(candidate, propertyCatalog), []);
  assert.ok(candidate.findings.length > 0);
  assert.ok(candidate.findings.every(finding => finding.severity === 'blocking'));
  assert.equal(candidate.authorityEffect, 'none');
  assert.equal(candidate.validation.semanticAcceptance, 'required_independent');
});

test('forward/reverse indexes are derived on demand and incremental closures equal the full oracle', () => {
  for (const trigger of candidate.invalidation.triggers) {
    const optimized = closureByAdjacency(trigger.seedRefs, candidate.operationGraph.edges);
    const oracle = closureByScan(trigger.seedRefs, candidate.operationGraph.edges);
    assert.equal(canonical(optimized.refs), canonical(oracle.refs), trigger.triggerRef);
    assert.equal(
      canonical(optimized.refs),
      canonical(trigger.affectedNodeRefs),
      trigger.triggerRef,
    );
  }
});

test('finding order is stable across repeated full validation', () => {
  const baseline = canonical(validateCandidate(candidate, propertyCatalog));
  for (let attempt = 0; attempt < 8; attempt += 1)
    assert.equal(canonical(validateCandidate(clone(candidate), propertyCatalog)), baseline);
});

for (const fixture of fixtures) {
  test(`adversarial fixture rejects ${fixture.fixtureId}`, () => {
    const findings = validateCandidate(mutate(candidate, fixture.mutation), propertyCatalog);
    assert.ok(
      findings.some(finding => finding.code === fixture.expectedCode),
      `${fixture.fixtureId} did not emit ${fixture.expectedCode}: ${JSON.stringify(findings)}`,
    );
  });
}
