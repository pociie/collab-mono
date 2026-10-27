#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const {
  buildShadow,
  runtimeHandoffForProjection,
} = require('./request_execution_expression_shadow_adapter.cjs');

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

function enabledShadow(mode = 'loop', topologyRequirement = 'none') {
  return buildShadow({
    enabled: true,
    request: REQUEST,
    composition: COMPOSITION,
    requestRef: REQUEST_REF,
    compositionRef: COMPOSITION_REF,
    requestBytes: REQUEST_BYTES,
    compositionBytes: COMPOSITION_BYTES,
    mode,
    topologyRequirement,
    projectionId: `projection:test-shadow:${mode}:${topologyRequirement}`,
  });
}

test('feature-disabled adapter performs no expression construction', () => {
  const result = buildShadow({ enabled: false });
  assert.equal(result.expression, undefined);
  assert.deepEqual(result.runtimeHandoff, {
    kind: 'runtime-request-execution-expression-shadow/v1',
    status: 'disabled',
    reportOnly: true,
    authorityEffect: 'none',
    acceptedAsExecutionEvidence: false,
    consumerRef: '@collab/feature-agent-runtime/composition#runtimeExecutionPreparationUseCases',
    findingCodes: [],
    rollbackDisposition: 'disable_request_execution_expression_shadow',
  });
});

test('enabled adapter builds a validated report-only handoff for all route combinations', () => {
  for (const mode of COMPOSITION.modeActivation.modes.map(item => item.mode)) {
    for (const topology of COMPOSITION.topologyActivation.requirements.map(
      item => item.topologyRequirement,
    )) {
      const result = enabledShadow(mode, topology);
      assert.equal(result.runtimeHandoff.status, 'ready', `${mode}:${topology}`);
      assert.equal(result.runtimeHandoff.acceptedAsExecutionEvidence, false);
      assert.equal(result.runtimeHandoff.authorityEffect, 'none');
      assert.deepEqual(result.runtimeHandoff.findingCodes, []);
    }
  }
});

test('stale or private expression candidates fail before runtime handoff', () => {
  const stale = enabledShadow();
  stale.expression.requestBinding.requestDigest = `sha256:${'1'.repeat(64)}`;
  const staleHandoff = runtimeHandoffForProjection({
    request: REQUEST,
    composition: COMPOSITION,
    projection: stale.expression,
    requestRef: REQUEST_REF,
    compositionRef: COMPOSITION_REF,
    requestBytes: REQUEST_BYTES,
    compositionBytes: COMPOSITION_BYTES,
  });
  assert.equal(staleHandoff.status, 'invalid');
  assert.ok(staleHandoff.findingCodes.includes('binding.request_digest'));

  const privateCandidate = enabledShadow();
  privateCandidate.expression.rawPrompt = 'not retained';
  const privateHandoff = runtimeHandoffForProjection({
    request: REQUEST,
    composition: COMPOSITION,
    projection: privateCandidate.expression,
    requestRef: REQUEST_REF,
    compositionRef: COMPOSITION_REF,
    requestBytes: REQUEST_BYTES,
    compositionBytes: COMPOSITION_BYTES,
  });
  assert.equal(privateHandoff.status, 'invalid');
  assert.ok(
    privateHandoff.findingCodes.some(
      finding =>
        finding.includes('must NOT have additional properties') ||
        finding.includes('forbidden_key'),
    ),
  );
});
