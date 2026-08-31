#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const test = require('node:test');
const {
  PATHS,
  REPO_ROOT,
  applyDelta,
  buildCandidate,
  read,
  sha,
} = require('../../knowledge-context/scripts/knowledge_context_adoption_model.cjs');
const { buildAssessment } = require('./knowledge_context_adoption_assessment_model.cjs');
const { check } = require('./check_knowledge_context_adoption_assessment.cjs');

const PHASE_40_TRANSITION_COMMIT = 'e935166f969a0d39a287bfbad4bd1a636166c721';
const HISTORICAL_PHASE_30_PATH =
  'artifacts/loop-architecture/package/documentation-surface-contract/vocabularies/documentation-surface-catalog.json';
const P_APM_007_SURFACE_REF =
  'artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/records/phase-50-package-migration/contract.md';

test('generated report-only adoption assessment passes', () => {
  assert.deepEqual(check(buildAssessment()), []);
});

test('runtime adoption, semantic loss, and missing unavailable results fail closed', () => {
  const runtime = buildAssessment();
  runtime.decision.runtimeAdoption = 'claimed';
  assert(check(runtime).some(finding => finding.code === 'decision_invalid'));
  const semantic = buildAssessment();
  semantic.semanticCoverage.translationLoss = 1;
  assert(check(semantic).some(finding => finding.code === 'semantic_coverage_invalid'));
  const unavailable = buildAssessment();
  unavailable.typedUnavailable = [];
  assert(check(unavailable).some(finding => finding.code === 'typed_unavailable_loss'));
});

test('P-APM-007 documentation policy change invalidates and refreshes both projections', () => {
  const priorCatalogBytes = execFileSync(
    'git',
    ['show', `${PHASE_40_TRANSITION_COMMIT}:${HISTORICAL_PHASE_30_PATH}`],
    { cwd: REPO_ROOT },
  );
  const currentCatalogBytes = read(PATHS.phase30);
  const priorCatalog = JSON.parse(priorCatalogBytes.toString('utf8'));
  const currentCatalog = JSON.parse(currentCatalogBytes.toString('utf8'));
  assert.equal(
    priorCatalog.surfaces.some(surface => surface.artifactRef === P_APM_007_SURFACE_REF),
    false,
  );
  assert.equal(
    currentCatalog.surfaces.some(surface => surface.artifactRef === P_APM_007_SURFACE_REF),
    true,
  );
  assert.notEqual(sha(priorCatalogBytes), sha(currentCatalogBytes));

  const sourceOverrides = { [PATHS.phase30]: priorCatalogBytes };
  const staleCandidate = buildCandidate({ sourceOverrides });
  const refreshedCandidate = buildCandidate();
  const staleAssessment = buildAssessment({ sourceOverrides });
  const refreshedAssessment = buildAssessment();
  const phase30Binding = candidate =>
    candidate.sourceBindings.find(binding => binding.sourceId === 'phase-30-documentation-catalog');

  assert.notEqual(phase30Binding(staleCandidate).digest, phase30Binding(refreshedCandidate).digest);
  assert.notEqual(staleCandidate.integrity.digest, refreshedCandidate.integrity.digest);
  assert.equal(
    staleCandidate.knowledgeProjection.integrity.digest,
    refreshedCandidate.knowledgeProjection.integrity.digest,
  );
  assert.notEqual(
    staleCandidate.fullExecutionContext.integrity.digest,
    refreshedCandidate.fullExecutionContext.integrity.digest,
  );
  assert.notEqual(
    staleCandidate.deltaExecutionContext.integrity.digest,
    refreshedCandidate.deltaExecutionContext.integrity.digest,
  );
  assert.deepEqual(
    applyDelta(refreshedCandidate.baseExecutionContext, refreshedCandidate.deltaExecutionContext),
    refreshedCandidate.fullExecutionContext,
  );
  assert.notEqual(
    staleAssessment.candidateBinding.candidateDigest,
    refreshedAssessment.candidateBinding.candidateDigest,
  );
  assert.notEqual(
    staleAssessment.candidateBinding.fullContextDigest,
    refreshedAssessment.candidateBinding.fullContextDigest,
  );
  assert.notEqual(
    staleAssessment.candidateBinding.deltaContextDigest,
    refreshedAssessment.candidateBinding.deltaContextDigest,
  );
  assert.deepEqual(check(refreshedAssessment), []);
});
