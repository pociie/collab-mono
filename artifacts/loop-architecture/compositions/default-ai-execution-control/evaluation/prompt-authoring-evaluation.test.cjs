#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const {
  evaluationSuiteFindings,
  readJson,
  semanticFindings,
  validateInputContractExamples,
} = require('../scripts/check_input_contract_examples.cjs');

function suite() {
  return JSON.parse(
    JSON.stringify(readJson('evaluation/prompt-authoring-evaluation-suite.v1.json')),
  );
}

function caseById(value, id) {
  const result = value.cases.find(item => item.id === id);
  if (!result) throw new Error(`missing evaluation case: ${id}`);
  return result;
}

test('all input examples and the prompt authoring suite conform', () => {
  assert.deepEqual(validateInputContractExamples(), []);
});

test('required negative-category coverage cannot be narrowed', () => {
  const value = suite();
  value.requiredCategories = value.requiredCategories.filter(item => item !== 'stale');
  assert.ok(evaluationSuiteFindings(value).some(item => item.includes('required category set')));
});

test('tracked prompt bodies and private runtime fields remain forbidden', () => {
  const value = suite();
  caseById(value, 'case:communication-ready').promptBody = 'forbidden';
  assert.ok(evaluationSuiteFindings(value).some(item => item.includes('promptBody')));
});

test('compound requests cannot collapse into a blended mode', () => {
  const value = suite();
  const compound = caseById(value, 'case:compound-request-decomposes');
  compound.expected.admission = 'ready';
  compound.expected.eligibleModeIds = ['loop'];
  compound.expected.prohibitedInferenceRefs = [];
  assert.ok(
    evaluationSuiteFindings(value).some(item => item.includes('compound requests must decompose')),
  );
});

test('delegated one-owner work cannot infer orchestration', () => {
  const value = suite();
  const delegated = caseById(value, 'case:delegated-one-owner-is-not-orchestration');
  delegated.expected.eligibleModeIds = ['orchestration'];
  delegated.expected.prohibitedInferenceRefs = [];
  assert.ok(evaluationSuiteFindings(value).some(item => item.includes('delegation cannot imply')));
});

test('ready cases collectively cover every execution mode', () => {
  const value = suite();
  caseById(value, 'case:session-control-ready').expected.eligibleModeIds = ['communication'];
  assert.ok(
    evaluationSuiteFindings(value).some(item => item.includes('cover all six execution modes')),
  );
});

test('structurally incomplete records remain schema findings instead of checker crashes', () => {
  const value = suite();
  delete value.promptBodyPolicy;
  assert.doesNotThrow(() => evaluationSuiteFindings(value));
  assert.doesNotThrow(() =>
    semanticFindings({ kind: 'prompt-work-request/v2', objectiveRevision: 'objective:v1' }),
  );
});

test('schema-invalid incomplete Knowledge candidates return deterministic findings', () => {
  const value = {
    kind: 'artifact-candidate-projection/v2',
    candidates: [{ family: 'knowledge', artifactKind: 'knowledge' }],
  };

  assert.deepEqual(semanticFindings(value), [
    '$.candidates[0].qualification: Knowledge candidate field must be an object for semantic inspection',
  ]);

  value.candidates[0].qualification = { state: 'qualified' };
  assert.deepEqual(semanticFindings(value), [
    '$.candidates[0].observation: qualified Knowledge candidate field must be an object for semantic inspection',
    '$.candidates[0].applicability: qualified Knowledge candidate field must be an object for semantic inspection',
    '$.candidates[0].compatibility: qualified Knowledge candidate field must be an object for semantic inspection',
    '$.candidates[0].knowledgeMetadata: qualified Knowledge candidate field must be an object for semantic inspection',
  ]);
});
