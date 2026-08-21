'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');

const {
  DEFAULTS,
  fitnessReport,
  loadCheckers,
} = require('./check_architecture_domain_research_fitness.cjs');

function load(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

test('package fitness retains the three pre-existing findings and composes both semantic IR states', () => {
  const report = fitnessReport();
  assert.equal(report.status, 'report_only');
  assert.equal(report.authorityEffect, 'none');
  assert.equal(report.acceptedAsEvidence, false);
  assert.deepEqual(
    report.checks.map(check => check.checkId),
    [
      'catalog',
      'registry_coverage',
      'research_packet',
      'workflow_projection',
      'evaluation_corpus',
      'semantic_ir_pending_baseline',
      'semantic_ir_candidate',
    ],
  );
  assert.deepEqual(
    report.checks.flatMap(check => check.findings.map(finding => finding.id)),
    ['registry_digest_mismatch', 'source_digest_mismatch', 'bound_packet_invalid'],
  );
  for (const checkId of ['semantic_ir_pending_baseline', 'semantic_ir_candidate']) {
    const semantic = report.checks.find(check => check.checkId === checkId);
    assert.equal(semantic.acceptedAsEvidence, true);
    assert.equal(semantic.structuralValidity, true);
    assert.equal(semantic.referentialValidity, true);
    assert.equal(semantic.freshness, true);
    assert.equal(semantic.qualificationReady, false);
    assert.equal(semantic.semanticAcceptance, 'required_external');
  }
  const candidate = report.checks.find(check => check.checkId === 'semantic_ir_candidate');
  assert.equal(candidate.externalEvidenceReadback, 'not_requested');
  assert.equal(
    candidate.populationDigests.materialRulePopulation,
    'sha256:ff9fd11538055d6f09d9a671600bc8adfbdbb87ace9227d1e5fb6da5bf7024ab',
  );
  assert.equal(candidate.indexProjection.impactAlgorithm, 'typed-directed-seed-bounded/v1');
  assert.equal(candidate.optimizationMeasurements.candidate.duplication.storedOwnerPendingItems, 0);
  assert.equal(
    candidate.optimizationMeasurements.candidate.duplication.storedSuccessorDefermentRefs,
    0,
  );
  assert.equal(
    candidate.optimizationMeasurements.fanOut.selectivity.siblingRuleFanOutViolations,
    0,
  );
  assert.equal(
    candidate.optimizationMeasurements.fanOut.selectivity.deferredEdgeDomainBridgeViolations,
    0,
  );
  assert.equal(candidate.optimizationMeasurements.fanOut.selectivity.catalogEdgeCandidateCount, 13);
});

test('one failed layer fails package fitness without granting authority', () => {
  const coverage = load(DEFAULTS.coverage);
  coverage.integrity.digest = `sha256:${'0'.repeat(64)}`;
  const report = fitnessReport({ coverage });
  assert.equal(report.acceptedAsEvidence, false);
  assert.equal(report.authorityEffect, 'none');
  assert.equal(
    report.checks.find(check => check.checkId === 'registry_coverage').acceptedAsEvidence,
    false,
  );
});

test('unavailable checker dependency is typed and never treated as a pass', () => {
  const checkers = loadCheckers(() => {
    const error = new Error('Cannot find module ajv/dist/2020');
    error.code = 'MODULE_NOT_FOUND';
    throw error;
  });
  const report = fitnessReport({}, checkers);
  assert.equal(report.availability, 'unavailable');
  assert.equal(report.acceptedAsEvidence, false);
  assert.deepEqual(report.limitationCodes, ['checker_dependency_unavailable']);
  assert.equal(report.authorityEffect, 'none');
});
