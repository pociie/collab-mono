#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {
  buildCandidate,
  evaluateCandidate,
  evaluatePhase60Packet,
} = require('./phase55_engineering_operation_model.cjs');

const repoRoot = path.resolve(__dirname, '../../../../..');
const corpus = JSON.parse(
  fs.readFileSync(
    path.join(
      repoRoot,
      'artifacts/loop-architecture/package/tool-adapter-contract/fixtures/engineering-operation-binding.phase-55-fixtures.json',
    ),
    'utf8',
  ),
);
const built = buildCandidate(repoRoot);
const baseline = built.candidate;
assert.deepEqual(evaluatePhase60Packet(built.phase60, repoRoot), []);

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
