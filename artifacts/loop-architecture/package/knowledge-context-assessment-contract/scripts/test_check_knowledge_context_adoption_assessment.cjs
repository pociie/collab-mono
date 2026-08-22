#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const { buildAssessment } = require('./knowledge_context_adoption_assessment_model.cjs');
const { check } = require('./check_knowledge_context_adoption_assessment.cjs');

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
