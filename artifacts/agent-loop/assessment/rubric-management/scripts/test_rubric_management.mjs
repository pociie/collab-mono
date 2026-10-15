#!/usr/bin/env node

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { checkRubricManagement } from './check_rubric_management.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../../../..');
const read = ref => JSON.parse(fs.readFileSync(path.join(root, ref), 'utf8'));
const clone = value => structuredClone(value);

const base = {
  definition: read('artifacts/agent-loop/work/cafe-study-visual-evidence/rubrics/cafe-study-visual.definition.json'),
  profile: read('artifacts/agent-loop/work/cafe-study-visual-evidence/profiles/cafe-study-visual.profile.json'),
  operation: read('.collab/artifacts/cafe-study-report-naver-map-2026-09-04/rubric-operation.json'),
  lineage: read('artifacts/agent-loop/work/cafe-study-visual-evidence/examples/cafe-study-rubric-lineage.example.json'),
  policy: read('artifacts/agent-loop/assessment/rubric-management/policy/rubric-management.policy.json'),
};

const issuesFor = mutation => {
  const fixture = clone(base);
  mutation?.(fixture);
  return checkRubricManagement({
    ...fixture,
    operationRef: '.collab/artifacts/cafe-study-report-naver-map-2026-09-04/rubric-operation.json',
    checkRefs: false,
    verifyDigests: false,
  });
};

test('the cafe pilot closes the generic semantic invariants', () => {
  assert.deepEqual(issuesFor(), []);
});

test('protected criteria cannot acquire a weight', () => {
  const issues = issuesFor(({ profile }) => {
    profile.criterionSettings.find(item => item.kind === 'mandatory').weight = 1;
  });
  assert(issues.some(issue => issue.startsWith('profile:protected-weight:')));
});

test('ordinal weighted arithmetic requires an explicit context-bound transformation', () => {
  const issues = issuesFor(({ profile }) => {
    profile.aggregationBinding.scaleTransformations = [];
  });
  assert(issues.some(issue => issue.startsWith('profile:ordinal-transformation:')));
});

test('independent role pairs require distinct principals', () => {
  const issues = issuesFor(({ operation }) => {
    const curator = operation.roleAssignments.find(item => item.roleClass === 'evidence_curator');
    const assessor = operation.roleAssignments.find(item => item.roleClass === 'assessor');
    assessor.principalRef = curator.principalRef;
  });
  assert(issues.includes('operation:principal-independence:evidence_curator:assessor'));
});

test('stale definition bindings cannot be mixed into a profile', () => {
  const issues = issuesFor(({ profile }) => {
    profile.definitionBinding.digest = `sha256:${'f'.repeat(64)}`;
  });
  assert(issues.includes('profile:definition-digest'));
});

test('provenance relation direction follows the declared entity activity and agent types', () => {
  const issues = issuesFor(({ operation }) => {
    operation.evidenceSnapshot.provenance.relations[0] = {
      type: 'used',
      fromId: 'entity:raw-image-manifest',
      toId: 'activity:collect-freeze',
    };
  });
  assert(issues.some(issue => issue.startsWith('operation:provenance-relation-type:used:')));
});

test('a retrospective profile cannot be represented as a complete managed assessment', () => {
  const issues = issuesFor(({ operation }) => {
    operation.assessment.state = 'complete';
  });
  assert(issues.includes('operation:retrospective-complete-claim'));
});

test('false allow observation requires a complete independently labeled outcome join', () => {
  const issues = issuesFor(({ operation }) => {
    const metric = operation.observation.metrics.find(item => item.metricId === 'rubric.outcome.false_allow');
    metric.status = 'observed';
    metric.value = 0;
  });
  assert(issues.includes('operation:outcome-claim-ceiling:rubric.outcome.false_allow'));
});

test('lineage supersession cannot point forward', () => {
  const issues = issuesFor(({ lineage }) => {
    lineage.events[0].supersedesEventIds = [lineage.events[1].eventId];
  });
  assert(issues.some(issue => issue.startsWith('lineage:forward-supersession:')));
});
