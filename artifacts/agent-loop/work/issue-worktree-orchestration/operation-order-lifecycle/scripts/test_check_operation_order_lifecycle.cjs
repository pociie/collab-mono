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
  sha,
  closureByAdjacency,
  closureByScan,
  semanticOracleProjection,
} = require('./operation_order_lifecycle_model.cjs');

const candidate = JSON.parse(fs.readFileSync(path.join(REPOSITORY_ROOT, CANDIDATE_PATH), 'utf8'));
const propertyCatalog = JSON.parse(
  fs.readFileSync(path.join(REPOSITORY_ROOT, PROPERTY_PATH), 'utf8'),
);
const fixtures = JSON.parse(
  fs.readFileSync(
    path.join(
      REPOSITORY_ROOT,
      'artifacts/agent-loop/work/issue-worktree-orchestration/operation-order-lifecycle/fixtures/adversarial-fixtures.json',
    ),
    'utf8',
  ),
).fixtures;

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function mutate(base, catalog, mutation) {
  const value = clone(base);
  const semantics = clone(catalog);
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
  } else if (mutation === 'remove_readiness_fan_in_edge') {
    value.operationGraph.edges = value.operationGraph.edges.filter(
      item => item.edgeId !== 'edge:hard:capability-to-ready-join',
    );
  } else if (mutation === 'corrupt_phase05_raw_digest') {
    value.phaseBinding.predecessors.phase05.rawDigest = 'sha256:wrong';
  } else if (mutation === 'corrupt_phase05_internal_digest') {
    value.phaseBinding.predecessors.phase05.internalDigest = 'sha256:wrong';
  } else if (mutation === 'collapse_phase05_artifact_plan_revisions') {
    value.phaseBinding.predecessors.phase05.artifactContractPhaseRevision =
      value.phaseBinding.predecessors.phase05.currentPlanRevision;
  } else if (mutation === 'corrupt_phase10_raw_digest') {
    value.phaseBinding.predecessors.phase10.rawDigest = 'sha256:wrong';
  } else if (mutation === 'corrupt_phase10_internal_digest') {
    value.phaseBinding.predecessors.phase10.internalDigest = 'sha256:wrong';
  } else if (mutation === 'corrupt_phase10_contract_revision') {
    value.phaseBinding.predecessors.phase10.artifactContractPhaseRevision += 1;
  } else if (mutation === 'conflate_context_and_operation_types') {
    value.contextMapBoundary.contextMapObjectType =
      value.contextMapBoundary.operationGraphObjectType;
  } else if (mutation === 'corrupt_context_map_revision') {
    value.contextMapBoundary.contextMapRevision += 1;
  } else if (mutation === 'disable_context_map_compatibility') {
    value.contextMapBoundary.compatibilityCheck = 'disabled';
  } else if (mutation === 'remove_translation_binding') {
    delete value.sharedDefinitions.bindingDefinitions[0].translation;
  } else if (mutation === 'corrupt_blocker_edge_refs') {
    value.sharedDefinitions.bindingDefinitions[0].edgeRefs = [];
  } else if (mutation === 'corrupt_blocker_binding_digest') {
    value.findings[0].bindingDigest = 'sha256:wrong';
  } else if (mutation === 'claim_missing_context_as_accepted_deferment') {
    value.findings.find(
      item => item.disposition === 'blocked_by_missing_context_map_contract',
    ).disposition = 'blocked_by_accepted_predecessor_deferment';
  } else if (mutation === 'collapse_lifecycle_axes') {
    value.lifecycle.collapsePolicy = 'single_shared_state_enum';
  } else if (mutation === 'remove_lifecycle_join') {
    value.lifecycle.mappings[0].joinRefs = [];
  } else if (mutation === 'remove_lifecycle_divergence') {
    value.lifecycle.divergenceRules.pop();
  } else if (mutation === 'collapse_causal_meaning') {
    value.causalBoundary.causationIdMeaning = 'root_cause_claim';
  } else if (mutation === 'remove_causal_evidence_field') {
    value.causalBoundary.causalClaimRequiredFields.pop();
  } else if (mutation === 'disable_legacy_source_digest_gate') {
    value.deprecatedRootProtocol.sourceDigestPreservationRequired = false;
  } else if (mutation === 'disable_legacy_materialization_gate') {
    value.deprecatedRootProtocol.destinationMaterializationRequired = false;
  } else if (mutation === 'disable_legacy_zero_consumer_gate') {
    value.deprecatedRootProtocol.zeroConsumerRequiredBeforeDeletion = false;
  } else if (mutation === 'enable_legacy_output_target') {
    value.deprecatedRootProtocol.activeOutputTarget = true;
  } else if (mutation === 'disable_legacy_authority_gate') {
    value.deprecatedRootProtocol.authorityGateRequiredBeforeDeletion = false;
  } else if (mutation === 'disable_legacy_acceptance_gate') {
    value.deprecatedRootProtocol.ownerAcceptanceRequiredBeforeDeletion = false;
  } else if (mutation === 'bypass_deprecated_root_cutover') {
    value.deprecatedRootProtocol.orderedNodeRefs.splice(2, 1);
  } else if (mutation === 'truncate_affected_closure') {
    value.invalidation.triggers[0].affectedNodeRefs.pop();
  } else if (mutation === 'corrupt_semantic_oracle_digest') {
    value.invalidation.triggers[0].semanticOracle.changeScoped.orderedFindingDigest =
      'sha256:wrong';
  } else if (mutation === 'empty_property_semantic_definitions') {
    semantics.semanticDefinitions = [];
  } else if (mutation === 'empty_property_pointer_groups') {
    semantics.propertyGroups = [];
  } else throw new Error(`unknown mutation: ${mutation}`);
  if (mutation.startsWith('empty_property_')) {
    const digest = sha(canonical(semantics));
    value.sharedDefinitions.propertySemanticsDigest = digest;
    value.propertySemanticsBinding.digest = digest;
  }
  value.integrity.digest = 'sha256:pending';
  value.integrity.digest = sha(canonical(value));
  return { candidate: value, propertyCatalog: semantics };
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

test('predecessor evidence keeps accepted artifact and current plan revisions distinct', () => {
  const phase05 = candidate.phaseBinding.predecessors.phase05;
  const phase10 = candidate.phaseBinding.predecessors.phase10;
  assert.equal(phase05.artifactContractPhaseRevision, 2);
  assert.equal(phase05.currentPlanRevision, 4);
  assert.equal(phase10.artifactContractPhaseRevision, 2);
  assert.equal(phase10.currentPlanRevision, 2);
  assert.equal(candidate.phaseBinding.predecessors.compatibility.authorityEffect, 'none');
});

test('typed blockers preserve exact accepted-deferment, missing-context and same-domain distributions', () => {
  const counts = Object.fromEntries(
    [
      'blocked_by_accepted_predecessor_deferment',
      'blocked_by_missing_context_map_contract',
      'blocked_by_same_domain_operation_rule_decision',
    ].map(disposition => [
      disposition,
      candidate.findings.filter(item => item.disposition === disposition).length,
    ]),
  );
  assert.deepEqual(counts, {
    blocked_by_accepted_predecessor_deferment: 2,
    blocked_by_missing_context_map_contract: 32,
    blocked_by_same_domain_operation_rule_decision: 8,
  });
  assert.deepEqual(
    [...new Set(candidate.findings.flatMap(item => item.edgeRefs))].sort(),
    candidate.operationGraph.edges.map(item => item.edgeId).sort(),
  );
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

test('semantic invalidation projections match the full affected-closure oracle', () => {
  for (const trigger of candidate.invalidation.triggers)
    assert.deepEqual(
      trigger.semanticOracle,
      semanticOracleProjection(candidate, trigger.seedRefs),
      trigger.triggerRef,
    );
});

test('property semantics use materially distinct groups with complete lower-overhead pointers', () => {
  assert.ok(propertyCatalog.semanticDefinitions.length > 1);
  const pointers = propertyCatalog.propertyGroups.flatMap(item => item.propertyPointers);
  assert.equal(pointers.length, new Set(pointers).size);
  assert.ok(Buffer.byteLength(JSON.stringify(propertyCatalog)) < 37540);
});

for (const fixture of fixtures) {
  test(`adversarial fixture rejects ${fixture.fixtureId}`, () => {
    const mutated = mutate(candidate, propertyCatalog, fixture.mutation);
    const findings = validateCandidate(mutated.candidate, mutated.propertyCatalog);
    assert.ok(
      findings.some(finding => finding.code === fixture.expectedCode),
      `${fixture.fixtureId} did not emit ${fixture.expectedCode}: ${JSON.stringify(findings)}`,
    );
  });
}
