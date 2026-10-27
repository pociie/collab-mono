#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const {
  buildProjectionFixture,
  projectionDigest,
  validateExpression,
} = require('./check_request_execution_expression.cjs');

const ROOT = path.resolve(__dirname, '../../../../..');
const REQUEST_REF = path.resolve(
  ROOT,
  'artifacts/loop-architecture/compositions/default-ai-execution-control/examples/prompt-work-request.v2.minimal.example.json',
);
const COMPOSITION_REF = path.resolve(
  ROOT,
  'artifacts/loop-architecture/compositions/default-ai-execution-control/composition.json',
);
const REQUEST_BYTES = fs.readFileSync(REQUEST_REF);
const COMPOSITION_BYTES = fs.readFileSync(COMPOSITION_REF);
const REQUEST = JSON.parse(REQUEST_BYTES);
const COMPOSITION = JSON.parse(COMPOSITION_BYTES);

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function fixture() {
  return buildProjectionFixture({
    request: REQUEST,
    composition: COMPOSITION,
    requestRef: REQUEST_REF,
    compositionRef: COMPOSITION_REF,
    requestBytes: REQUEST_BYTES,
    compositionBytes: COMPOSITION_BYTES,
  });
}

function findingsFor(projection) {
  projection.integrity.digest = projectionDigest(projection);
  return validateExpression({
    request: REQUEST,
    composition: COMPOSITION,
    projection,
    requestRef: REQUEST_REF,
    compositionRef: COMPOSITION_REF,
    requestBytes: REQUEST_BYTES,
    compositionBytes: COMPOSITION_BYTES,
  });
}

test('complete request expression passes all closed partitions', () => {
  assert.deepEqual(findingsFor(fixture()), []);
});

test('builder produces a closed expression for every mode and topology pair', () => {
  for (const mode of COMPOSITION.modeActivation.modes.map(item => item.mode)) {
    for (const topologyRequirement of COMPOSITION.topologyActivation.requirements.map(
      item => item.topologyRequirement,
    )) {
      const projection = buildProjectionFixture({
        request: REQUEST,
        composition: COMPOSITION,
        requestRef: REQUEST_REF,
        compositionRef: COMPOSITION_REF,
        requestBytes: REQUEST_BYTES,
        compositionBytes: COMPOSITION_BYTES,
        mode,
        topologyRequirement,
        projectionId: `projection:test:${mode}:${topologyRequirement}`,
      });
      assert.deepEqual(findingsFor(projection), [], `${mode}:${topologyRequirement}`);
    }
  }
});

test('omitted request semantic unit fails exact coverage', () => {
  const projection = fixture();
  const removed = projection.requirementCoverage.pop();
  assert.ok(findingsFor(projection).includes(`requirements.missing:${removed.sourcePath}`));
});

test('duplicate request semantic unit does not hide omission', () => {
  const projection = fixture();
  projection.requirementCoverage.push(clone(projection.requirementCoverage[0]));
  assert.ok(findingsFor(projection).some(finding => finding.startsWith('requirements.duplicate:')));
});

test('unknown consumer binding fails closed', () => {
  const projection = fixture();
  projection.requirementCoverage[0].consumerBindings = ['stage:missing-stage'];
  assert.ok(
    findingsFor(projection).some(finding => finding.startsWith('requirements.unknown_consumer:')),
  );
});

test('existing but semantically incompatible consumer binding fails closed', () => {
  const projection = fixture();
  const privacy = projection.requirementCoverage.find(row => row.semanticRole === 'privacy_policy');
  privacy.consumerBindings = ['stage:routing'];
  assert.ok(
    findingsFor(projection).includes(
      `requirements.incompatible_consumer:${privacy.sourcePath}:stage:routing`,
    ),
  );
});

test('omitted stage, concern, output, family, fallback, and boundary are all detected', () => {
  const projections = [
    ['stageCoverage', 'stages.missing:'],
    ['concernCoverage', 'concerns.missing:'],
    ['outputCoverage', 'outputs.missing:'],
    ['artifactFamilyCoverage', 'artifact_families.missing:'],
    ['capabilityFallbackCoverage', 'capability_fallbacks.missing:'],
    ['nativeBoundaryCoverage', 'native_boundaries.missing:'],
  ];
  for (const [field, findingPrefix] of projections) {
    const projection = fixture();
    projection[field].pop();
    assert.ok(
      findingsFor(projection).some(finding => finding.startsWith(findingPrefix)),
      field,
    );
  }
});

test('inactive stages and their outputs must be explicitly not_required', () => {
  const projection = fixture();
  const inactiveStage = projection.stageCoverage.find(row => row.disposition === 'not_required');
  inactiveStage.disposition = 'activated';
  inactiveStage.evidenceRefs = ['evidence:invalid-activation'];
  assert.ok(
    findingsFor(projection).includes(`stages.inactive_disposition:${inactiveStage.stageId}`),
  );

  const outputProjection = fixture();
  const inactiveOutput = outputProjection.outputCoverage.find(
    row => row.disposition === 'not_required',
  );
  inactiveOutput.disposition = 'expected';
  inactiveOutput.evidenceRefs = ['evidence:invalid-output'];
  assert.ok(
    findingsFor(outputProjection).includes(
      `outputs.inactive_disposition:${inactiveOutput.outputId}`,
    ),
  );
});

test('an active stage or output cannot be silently marked not_required', () => {
  const projection = fixture();
  const activeStage = projection.stageCoverage.find(row => row.disposition === 'activated');
  activeStage.disposition = 'not_required';
  activeStage.evidenceRefs = [];
  assert.ok(findingsFor(projection).includes(`stages.active_disposition:${activeStage.stageId}`));

  const outputProjection = fixture();
  const activeOutput = outputProjection.outputCoverage.find(row => row.disposition === 'expected');
  activeOutput.disposition = 'not_required';
  activeOutput.evidenceRefs = [];
  assert.ok(
    findingsFor(outputProjection).includes(`outputs.active_disposition:${activeOutput.outputId}`),
  );
});

test('a requirement cannot map to an inactive stage even when that stage exists', () => {
  const projection = fixture();
  const artifactKind = projection.requirementCoverage.find(
    row => row.semanticRole === 'accepted_artifact_kind',
  );
  projection.selection.mode = 'session_control';
  artifactKind.consumerBindings = ['stage:artifact-reuse'];

  const mode = COMPOSITION.modeActivation.modes.find(item => item.mode === 'session_control');
  const topology = COMPOSITION.topologyActivation.requirements.find(
    item => item.topologyRequirement === 'none',
  );
  const active = new Set(
    mode.activeStageIds.filter(stageId => topology.activeStageIds.includes(stageId)),
  );
  projection.stageCoverage.forEach(row => {
    row.disposition = active.has(row.stageId) ? 'activated' : 'not_required';
    row.evidenceRefs = active.has(row.stageId) ? [`evidence:stage:${row.stageId}`] : [];
  });
  const stageByComponent = new Map(COMPOSITION.stages.map(stage => [stage.componentId, stage.id]));
  projection.outputCoverage.forEach(row => {
    const required = active.has(stageByComponent.get(row.componentId));
    row.disposition = required ? 'expected' : 'not_required';
    row.evidenceRefs = required ? [`evidence:output:${row.outputId}`] : [];
  });

  assert.ok(
    findingsFor(projection).includes(
      `requirements.inactive_stage_consumer:${artifactKind.sourcePath}:stage:artifact-reuse`,
    ),
  );
});

test('hold and unresolved facts reject complete_expression', () => {
  const projection = fixture();
  projection.requirementCoverage[0].disposition = 'hold';
  projection.unresolved.missingFactRefs = ['missing:objective-owner'];
  const findings = findingsFor(projection);
  assert.ok(findings.includes('overall.hold_required'));
  assert.ok(findings.includes('overall.incomplete_expression_claim'));
});

test('superseded members require a superseded aggregate', () => {
  const projection = fixture();
  projection.stageCoverage[0].disposition = 'superseded';
  const findings = findingsFor(projection);
  assert.ok(findings.includes('overall.superseded_required'));
});

test('stale request and Composition digests are rejected', () => {
  const requestProjection = fixture();
  requestProjection.requestBinding.requestDigest = `sha256:${'1'.repeat(64)}`;
  assert.ok(findingsFor(requestProjection).includes('binding.request_digest'));

  const compositionProjection = fixture();
  compositionProjection.compositionBinding.compositionDigest = `sha256:${'2'.repeat(64)}`;
  assert.ok(findingsFor(compositionProjection).includes('binding.composition_digest'));
});

test('positive family and native-boundary dispositions require evidence', () => {
  const familyProjection = fixture();
  familyProjection.artifactFamilyCoverage[0].evidenceRefs = [];
  assert.ok(
    findingsFor(familyProjection).some(finding =>
      finding.startsWith('artifact_families.considered_without_evidence:'),
    ),
  );

  const boundaryProjection = fixture();
  const requiredBoundary = boundaryProjection.nativeBoundaryCoverage.find(
    row => row.disposition === 'required',
  );
  requiredBoundary.evidenceRefs = [];
  assert.ok(
    findingsFor(boundaryProjection).includes(
      `native_boundaries.required_without_evidence:${requiredBoundary.boundaryId}`,
    ),
  );
});

test('loop and orchestration cannot omit plan and phase ownership', () => {
  const projection = fixture();
  projection.selection.mode = 'loop';
  const loopMode = COMPOSITION.modeActivation.modes.find(item => item.mode === 'loop');
  const topology = COMPOSITION.topologyActivation.requirements.find(
    item => item.topologyRequirement === 'none',
  );
  const active = new Set(
    loopMode.activeStageIds.filter(stageId => topology.activeStageIds.includes(stageId)),
  );
  projection.stageCoverage.forEach(row => {
    row.disposition = active.has(row.stageId) ? 'activated' : 'not_required';
    row.evidenceRefs = active.has(row.stageId) ? [`evidence:stage:${row.stageId}`] : [];
  });
  const stageByComponent = new Map(COMPOSITION.stages.map(stage => [stage.componentId, stage.id]));
  projection.outputCoverage.forEach(row => {
    const required = active.has(stageByComponent.get(row.componentId));
    row.disposition = required ? 'expected' : 'not_required';
    row.evidenceRefs = required ? [`evidence:output:${row.outputId}`] : [];
  });
  assert.ok(
    findingsFor(projection).includes('native_boundaries.plan_phase_required_for_iterative_mode'),
  );
});

test('tracked private prompt and runtime keys are rejected', () => {
  const projection = fixture();
  projection.privateReasoning = 'forbidden';
  assert.ok(
    findingsFor(projection).some(
      finding =>
        finding.includes('must NOT have additional properties') ||
        finding.includes('forbidden_key'),
    ),
  );
});
