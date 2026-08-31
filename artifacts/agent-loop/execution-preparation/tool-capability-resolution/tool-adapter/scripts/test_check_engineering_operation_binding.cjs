#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {
  ACTIVE_REPOSITORY_RUNTIME,
  withIntegrity,
} = require('../../../../improvement/engineering-optimization/scripts/shared_checker_execution_model.cjs');
const {
  CHECKER_MODEL_REF,
  REQUIRED_GENERATION_SOURCES,
  buildCandidate,
  evaluateCandidate,
  evaluatePhase60Packet,
} = require('./phase55_engineering_operation_model.cjs');

const repoRoot = path.resolve(__dirname, '../../../../../..');
const corpus = JSON.parse(
  fs.readFileSync(
    path.join(
      repoRoot,
      'artifacts/agent-loop/execution-preparation/tool-capability-resolution/tool-adapter/fixtures/engineering-operation-binding.phase-55-fixtures.json',
    ),
    'utf8',
  ),
);
const built = buildCandidate(repoRoot);
const baseline = built.candidate;
assert.deepEqual(baseline.repositoryRuntime, ACTIVE_REPOSITORY_RUNTIME);
assert.deepEqual(built.phase60.repositoryRuntime, ACTIVE_REPOSITORY_RUNTIME);
assert.deepEqual(evaluatePhase60Packet(built.phase60, repoRoot), []);
for (const [sourceRef, role] of [
  ['.nvmrc', 'repository_node_selector'],
  ['package.json', 'repository_node_engine_range'],
]) {
  const candidateSource = baseline.sources.find(source => source.ref === sourceRef);
  const packetBinding = built.phase60.contractBindings.find(binding => binding.ref === sourceRef);
  assert.ok(candidateSource, `${sourceRef} must be bound into the operation candidate`);
  assert.equal(candidateSource.role, role);
  assert.ok(packetBinding, `${sourceRef} must be bound into the Phase 60 packet`);
  assert.equal(packetBinding.digest, candidateSource.digest);
}
for (const sourceRef of REQUIRED_GENERATION_SOURCES) {
  const candidateSource = baseline.sources.find(source => source.ref === sourceRef);
  const packetBinding = built.phase60.contractBindings.find(binding => binding.ref === sourceRef);
  assert.ok(candidateSource, `${sourceRef} must be bound into the operation candidate`);
  assert.ok(packetBinding, `${sourceRef} must be bound into the Phase 60 packet`);
  assert.equal(packetBinding.digest, candidateSource.digest);
}
assert.equal(
  built.phase60.measurement.sourceModelDigest,
  baseline.sources.find(source => source.ref === CHECKER_MODEL_REF).digest,
  'the binding and Phase 60 packet must share the checker model identity',
);

const hiddenRuntimeDrift = structuredClone(baseline);
hiddenRuntimeDrift.repositoryRuntime.identityDigest = `sha256:${'0'.repeat(64)}`;
assert.ok(
  evaluateCandidate(withIntegrity(hiddenRuntimeDrift), repoRoot).some(
    finding => finding.code === 'repository_runtime_identity_mismatch',
  ),
  'hidden operation-binding repositoryRuntime drift must fail closed',
);
const hiddenPacketRuntimeDrift = structuredClone(built.phase60);
hiddenPacketRuntimeDrift.repositoryRuntime.inputs.engine.value = '>=22.22 <24';
assert.ok(
  evaluatePhase60Packet(withIntegrity(hiddenPacketRuntimeDrift), repoRoot).some(
    finding => finding.code === 'phase60_repository_runtime_identity_mismatch',
  ),
  'hidden Phase 60 repositoryRuntime drift must fail closed',
);

function mutate(candidate, mutation) {
  if (mutation === 'none') return;
  if (mutation === 'provider_status_rewrites_acceptance') {
    candidate.conformance.find(entry => entry.level === 'outcome_accepted').status = 'verified';
  } else if (mutation === 'wrong_target') {
    const operation = candidate.operationBindings.find(
      entry => entry.eventClass === 'source_effect',
    );
    operation.exactTargetRequired = false;
  } else if (mutation === 'stale_source') {
    candidate.sources.find(entry => entry.sourceClass === 'repository').digest =
      `sha256:${'0'.repeat(64)}`;
  } else if (mutation === 'verified_stage_without_evidence') {
    const adapter = candidate.adapterTranslations.find(entry => entry.providerFamily === 'git');
    const item = adapter.stages.find(entry => entry.id === 'process_start');
    item.status = 'verified';
    item.evidenceRefs = [];
    item.limitation = null;
  } else if (mutation === 'missing_stage_evidence_ref') {
    const item = candidate.adapterTranslations
      .find(entry => entry.providerFamily === 'validation')
      .stages.find(entry => entry.id === 'capability_negotiation');
    item.evidenceRefs[0].ref = 'artifacts/missing-evidence.json';
  } else if (mutation === 'false_stage_evidence_digest') {
    const item = candidate.adapterTranslations
      .find(entry => entry.providerFamily === 'validation')
      .stages.find(entry => entry.id === 'capability_negotiation');
    item.evidenceRefs[0].expectedDigest = `sha256:${'0'.repeat(64)}`;
  } else if (mutation === 'stale_stage_evidence') {
    const item = candidate.adapterTranslations
      .find(entry => entry.providerFamily === 'validation')
      .stages.find(entry => entry.id === 'capability_negotiation');
    const source = candidate.sources.find(entry => entry.ref === item.evidenceRefs[0].ref);
    source.digest = `sha256:${'0'.repeat(64)}`;
    item.evidenceRefs[0].expectedDigest = source.digest;
  } else if (mutation === 'wrong_stage_evidence_kind') {
    const item = candidate.adapterTranslations
      .find(entry => entry.providerFamily === 'validation')
      .stages.find(entry => entry.id === 'capability_negotiation');
    item.evidenceRefs[0].expectedContentKind = 'markdown';
  } else if (mutation === 'nonportable_stage_evidence') {
    const item = candidate.adapterTranslations
      .find(entry => entry.providerFamily === 'validation')
      .stages.find(entry => entry.id === 'capability_negotiation');
    item.evidenceRefs[0].ref = '../runtime-private-evidence.json';
  } else if (mutation === 'run_local_stage_evidence') {
    const source = {
      ref: '.collab/artifacts/loop-architecture-artifact-governance-refactor/phase-55/external-tool-surface-readiness.md',
      digest: 'sha256:dbef036c847f2f604b31c3b1793fa625fdc290f01905daf80aaa25a0b04be5cd',
      role: 'external_tool_readiness',
      sourceClass: 'run_local',
      contentKind: 'markdown',
    };
    candidate.sources.push(source);
    const item = candidate.adapterTranslations
      .find(entry => entry.providerFamily === 'validation')
      .stages.find(entry => entry.id === 'capability_negotiation');
    item.evidenceRefs = [
      {
        ref: source.ref,
        expectedDigest: source.digest,
        expectedSourceKind: source.sourceClass,
        expectedContentKind: source.contentKind,
      },
    ];
  } else if (mutation === 'failed_readback') {
    const adapter = candidate.adapterTranslations.find(entry => entry.providerFamily === 'git');
    adapter.stages.find(entry => entry.id === 'readback').status = 'failed';
    adapter.decision = 'qualified';
  } else if (mutation === 'ambiguous_selector') {
    candidate.adapterTranslations.find(entry => entry.providerFamily === 'git').targetPolicy =
      'selector: active';
  } else if (mutation === 'foreign_recipient_actionable') {
    candidate.operationBindings[0].foreignRecipientDisposition = 'apply_instruction';
  } else if (mutation === 'fallback_widens') {
    candidate.adapterTranslations[0].fallback = 'arbitrary_shell';
  } else if (mutation === 'state_axis_collapsed') {
    candidate.stateReconciliation.axes = candidate.stateReconciliation.axes.filter(
      entry => entry.id !== 'git',
    );
  } else {
    throw new Error(`unknown fixture mutation ${mutation}`);
  }
}

for (const fixture of corpus.cases) {
  const candidate = structuredClone(baseline);
  mutate(candidate, fixture.mutation);
  const findings = evaluateCandidate(candidate, repoRoot);
  if (fixture.expectedFinding === null) assert.deepEqual(findings, [], fixture.id);
  else
    assert.ok(
      findings.some(finding => finding.code === fixture.expectedFinding),
      `${fixture.id}: expected ${fixture.expectedFinding}, got ${findings.map(finding => finding.code).join(', ')}`,
    );
}

process.stdout.write(
  `engineering operation binding tests passed (${corpus.cases.length} fixtures)\n`,
);
