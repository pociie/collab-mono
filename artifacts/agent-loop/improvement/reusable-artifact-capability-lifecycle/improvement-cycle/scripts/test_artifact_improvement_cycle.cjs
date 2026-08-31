#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const { validateRecord } = require('./check_artifact_improvement_cycle.cjs');

const EXAMPLE = path.resolve(
  __dirname,
  '../examples/artifact-improvement-cycle.split.example.json',
);

function validRecord() {
  return JSON.parse(fs.readFileSync(EXAMPLE, 'utf8'));
}

function expectError(record, fragment) {
  const errors = validateRecord(record);
  assert.ok(
    errors.some(error => error.includes(fragment)),
    `expected ${fragment} in ${errors.join('\n')}`,
  );
}

test('accepts the closed report-only split example', () => {
  assert.deepEqual(validateRecord(validRecord()), []);
});

test('rejects candidate-author self validation', () => {
  const record = validRecord();
  record.separation.independentValidatorRef = record.separation.candidateAuthorRef;
  expectError(record, 'must be distinct');
});

test('rejects create without exhausted reuse discovery', () => {
  const record = validRecord();
  record.operationCandidate.operation = 'create';
  record.operationCandidate.targetArtifacts = [];
  record.operationCandidate.proposedArtifacts = ['artifact:new-candidate'];
  record.rubric.operationProfile = 'create';
  record.rubric.assessments = record.rubric.assessments
    .filter(row => !row.criterionId.startsWith('ARI-S'))
    .concat([
      {
        criterionId: 'ARI-C001',
        kind: 'qualifying',
        anchor: 'supported',
        evidenceRefs: ['evidence:gap'],
        limitations: [],
      },
      {
        criterionId: 'ARI-C002',
        kind: 'qualifying',
        anchor: 'supported',
        evidenceRefs: ['evidence:consumer-owner'],
        limitations: [],
      },
    ]);
  expectError(record, 'exhausted_existing_reuse');
});

test('rejects split without migration and consumer map', () => {
  const record = validRecord();
  record.validationPlan.migrationPlanRef = null;
  record.validationPlan.consumerMapRefs = [];
  expectError(record, 'is required for split');
});

test('rejects removal without independently verified zero consumers', () => {
  const record = validRecord();
  record.operationCandidate.operation = 'remove';
  record.operationCandidate.discoveryDisposition = 'retired_target_selected';
  record.operationCandidate.proposedArtifacts = [];
  record.rubric.operationProfile = 'remove';
  record.rubric.assessments = record.rubric.assessments
    .filter(row => !row.criterionId.startsWith('ARI-S'))
    .concat([
      {
        criterionId: 'ARI-D001',
        kind: 'qualifying',
        anchor: 'supported',
        evidenceRefs: ['evidence:usage-count-only'],
        limitations: ['consumer graph not independently verified'],
      },
      {
        criterionId: 'ARI-D002',
        kind: 'qualifying',
        anchor: 'independently_verified',
        evidenceRefs: ['evidence:retention'],
        limitations: [],
      },
    ]);
  expectError(record, 'derived eligibility false');
});

test('accepts an unsafe removal assessment only when it closes as require_context', () => {
  const record = validRecord();
  record.operationCandidate.operation = 'remove';
  record.operationCandidate.discoveryDisposition = 'retired_target_selected';
  record.operationCandidate.proposedArtifacts = [];
  record.rubric.operationProfile = 'remove';
  record.rubric.assessments = record.rubric.assessments
    .filter(row => !row.criterionId.startsWith('ARI-S'))
    .concat([
      {
        criterionId: 'ARI-D001',
        kind: 'qualifying',
        anchor: 'unavailable',
        evidenceRefs: [],
        limitations: ['active consumer closure unavailable'],
      },
      {
        criterionId: 'ARI-D002',
        kind: 'qualifying',
        anchor: 'independently_verified',
        evidenceRefs: ['evidence:retention'],
        limitations: [],
      },
    ]);
  record.rubric.eligible = false;
  record.decision.disposition = 'require_context';
  assert.deepEqual(validateRecord(record), []);
});

test('rejects aggregate scores even when the candidate otherwise passes', () => {
  const record = validRecord();
  record.rubric.score = 100;
  expectError(record, 'aggregate score');
});

test('rejects recursive lineage without an observed parent outcome', () => {
  const record = validRecord();
  record.parentCycleRef = 'artifact-improvement-cycle:parent-001';
  expectError(record, 'parent cycle and observed parent outcome');
});

test('rejects any claim that report-only removal was executed', () => {
  const record = validRecord();
  record.decision.removalExecuted = true;
  expectError(record, 'must equal false');
});
