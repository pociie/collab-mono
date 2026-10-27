#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const {
  CASE_FAMILIES,
  MODES,
  PARTITIONS,
  TOPOLOGIES,
  evaluatePlanCorpus,
} = require('./evaluate_plan_corpus_request_expression.cjs');

const SNAPSHOT_REF = path.resolve(
  __dirname,
  'request-execution-expression.plan-corpus-shadow.current.json',
);

test('every current docs/plan file is represented by a sanitized corpus digest', () => {
  const report = evaluatePlanCorpus();
  assert.ok(report.corpus.fileCount > 0);
  assert.equal(
    report.corpus.tracking.committed + report.corpus.tracking.working_tree_candidate,
    report.corpus.fileCount,
  );
  assert.equal(report.privacy.rawBodiesRetained, false);
  assert.equal(report.privacy.rawMatchesRetained, false);
  assert.equal(report.privacy.sourcePathsRetainedInReport, false);
  assert.deepEqual(Object.keys(report.structuralCoverage.caseFamilyMemberships), CASE_FAMILIES);
  assert.ok(
    Object.values(report.structuralCoverage.caseFamilyMemberships).every(count => count > 0),
  );
});

test('derived cases cover every mode, topology, and omission partition', () => {
  const evaluation = evaluatePlanCorpus().expressionEvaluation;
  assert.deepEqual(Object.keys(evaluation.modeCoverage), MODES);
  assert.deepEqual(Object.keys(evaluation.topologyCoverage), TOPOLOGIES);
  assert.deepEqual(
    Object.keys(evaluation.mutationCoverage),
    PARTITIONS.map(([name]) => name),
  );
  assert.ok(Object.values(evaluation.modeCoverage).every(count => count > 0));
  assert.ok(Object.values(evaluation.topologyCoverage).every(count => count > 0));
  assert.ok(Object.values(evaluation.mutationCoverage).every(count => count > 0));
  assert.equal(evaluation.validExpressionCount, evaluation.derivedCaseCount);
  assert.equal(evaluation.omissionDetectedCount, evaluation.derivedCaseCount);
  assert.equal(evaluation.staleDigestDetectedCount, evaluation.derivedCaseCount);
});

test('committed shadow report matches the exact current corpus', () => {
  const expected = JSON.parse(fs.readFileSync(SNAPSHOT_REF));
  assert.deepEqual(expected, evaluatePlanCorpus());
});
