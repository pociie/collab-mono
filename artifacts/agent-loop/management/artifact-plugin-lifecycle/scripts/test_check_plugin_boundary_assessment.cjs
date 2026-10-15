#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const {
  DEFAULT_RUBRIC,
  canonicalDigest,
  checkAssessment,
  checkRubric,
} = require('./check_plugin_boundary_assessment.cjs');

const loadRubric = () => JSON.parse(fs.readFileSync(DEFAULT_RUBRIC, 'utf8'));

function assessmentFor(rubric) {
  const record = {
    kind: 'plugin-boundary-assessment/v1',
    schemaVersion: 1,
    status: 'report_only',
    authorityEffect: 'none',
    rubricBinding: {
      ref: 'artifacts/agent-loop/management/artifact-plugin-lifecycle/rubrics/plugin-boundary-timing.rubric.json',
      revision: rubric.revision,
      digest: rubric.integrity.digest,
    },
    scopeRefs: ['artifacts/plugins/README.md'],
    candidates: [
      {
        id: 'candidate:loop-assurance',
        sourceRefs: ['artifacts/agent-loop/inspection/loop-conformance-inspection/loop.yaml'],
        proposedPluginId: 'architecture/loop-architecture-assurance',
        axisResults: Object.fromEntries(rubric.criteria.map(item => [item.id, 'pass'])),
        disposition: 'package_now',
        reasonCodes: ['independent-assurance-boundary'],
        triggerConditions: [],
        ownerActionRef: 'artifacts/agent-loop/management/artifact-plugin-lifecycle/loop.yaml',
      },
    ],
    limitations: ['report-only assessment grants no package transition authority'],
    integrity: { algorithm: 'sha256', digest: `sha256:${'0'.repeat(64)}` },
  };
  record.integrity.digest = canonicalDigest(record);
  return record;
}

const rubric = loadRubric();
assert.deepEqual(checkRubric(rubric), []);
assert.deepEqual(checkAssessment(rubric, assessmentFor(rubric)), []);

const mandatoryFailure = assessmentFor(rubric);
mandatoryFailure.candidates[0].axisResults.native_semantic_owner_preserved = 'fail';
mandatoryFailure.integrity.digest = canonicalDigest(mandatoryFailure);
assert(
  checkAssessment(rubric, mandatoryFailure).some(issue =>
    issue.startsWith('assessment:false-ready'),
  ),
);

const missingTrigger = assessmentFor(rubric);
missingTrigger.candidates[0].disposition = 'defer_until_trigger';
missingTrigger.candidates[0].proposedPluginId = 'design/frontend-design-operations';
missingTrigger.integrity.digest = canonicalDigest(missingTrigger);
assert(
  checkAssessment(rubric, missingTrigger).includes(
    'assessment:defer-trigger-missing:candidate:loop-assurance',
  ),
);

const directWithTarget = assessmentFor(rubric);
directWithTarget.candidates[0].disposition = 'retain_native_direct';
directWithTarget.integrity.digest = canonicalDigest(directWithTarget);
assert(
  checkAssessment(rubric, directWithTarget).includes(
    'assessment:nonpackage-target:candidate:loop-assurance',
  ),
);

const omittedAxis = assessmentFor(rubric);
delete omittedAxis.candidates[0].axisResults.contract_maturity;
omittedAxis.integrity.digest = canonicalDigest(omittedAxis);
assert(
  checkAssessment(rubric, omittedAxis).includes(
    'assessment:axis-coverage:candidate:loop-assurance',
  ),
);

console.log('Plugin boundary timing rubric checker tests passed (5 cases)');
