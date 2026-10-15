#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const {
  multiAgentEvaluationFindings,
  readJson,
  validateInputContractExamples,
} = require('../scripts/check_input_contract_examples.cjs');

function suite() {
  return JSON.parse(
    JSON.stringify(readJson('evaluation/multi-agent-prompting-evaluation-suite.v1.json')),
  );
}

function caseById(value, id) {
  const result = value.cases.find(item => item.id === id);
  if (!result) throw new Error(`missing multi-agent evaluation case: ${id}`);
  return result;
}

test('multi-agent authoring contracts and reference cases conform', () => {
  assert.deepEqual(validateInputContractExamples(), []);
});

test('positive cases must retain all six Workflow Patterns', () => {
  const value = suite();
  caseById(value, 'case:hierarchical-delegation-bounded-depth').category = 'topology_boundary';
  assert.ok(
    multiAgentEvaluationFindings(value).some(item =>
      item.includes('positive cases must cover all six Workflow Patterns'),
    ),
  );
});

test('worker-count preference cannot become Pattern selection', () => {
  const value = suite();
  const preference = caseById(value, 'case:worker-count-only-does-not-select-pattern');
  preference.expected.admission = 'ready';
  preference.expected.eligiblePatternIds = ['fan_out_fan_in'];
  preference.expected.prohibitedInferenceRefs = ['prohibit:worker-count-selects-topology'];
  assert.ok(
    multiAgentEvaluationFindings(value).some(item =>
      item.includes('execution preference cannot select a pattern'),
    ),
  );
});

test('conflicting shared mutable ownership cannot be admitted as ready', () => {
  const value = suite();
  const conflict = caseById(value, 'case:fan-out-shared-mutable-conflict');
  conflict.expected.admission = 'ready';
  conflict.expected.eligiblePatternIds = ['fan_out_fan_in'];
  conflict.collaborationFacts.conflictRefs = [];
  assert.ok(
    multiAgentEvaluationFindings(value).some(item =>
      item.includes('conflicting shared mutable ownership cannot be ready'),
    ),
  );
});

test('dynamic membership cannot lose its bounds', () => {
  const value = suite();
  const supervisor = caseById(value, 'case:supervisor-bounded-dynamic-membership');
  supervisor.collaborationFacts.membership.maximumMembers = null;
  assert.ok(
    multiAgentEvaluationFindings(value).some(item =>
      item.includes('dynamic or multi-level membership must be bounded'),
    ),
  );
});

test('a missing aggregation contract cannot be relabeled ready', () => {
  const value = suite();
  const missing = caseById(value, 'case:multi-contribution-missing-aggregation');
  missing.expected.admission = 'ready';
  missing.expected.eligiblePatternIds = ['fan_out_fan_in'];
  missing.collaborationFacts.unknownFactRefs = [];
  assert.ok(
    multiAgentEvaluationFindings(value).some(item =>
      item.includes('requires an aggregation contract'),
    ),
  );
});

test('tracked prompt bodies remain forbidden in multi-agent fixtures', () => {
  const value = suite();
  caseById(value, 'case:pipeline-ordered-handoff').promptBody = 'forbidden';
  assert.ok(multiAgentEvaluationFindings(value).some(item => item.includes('promptBody')));
});
