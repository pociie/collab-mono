#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const packageDir = path.resolve(__dirname, '..');

function load(name) {
  return JSON.parse(fs.readFileSync(path.join(packageDir, 'schemas', name), 'utf8'));
}

function localRef(root, reference) {
  assert.match(reference, /^#\//, `unsupported external $ref: ${reference}`);
  return reference
    .slice(2)
    .split('/')
    .reduce((value, key) => value[key], root);
}

function validate(root, schema, value, location = '$') {
  if (schema.$ref) return validate(root, localRef(root, schema.$ref), value, location);
  for (const child of schema.allOf || []) validate(root, child, value, location);
  if (schema.oneOf) {
    let matches = 0;
    for (const child of schema.oneOf) {
      try {
        validate(root, child, value, location);
        matches += 1;
      } catch {}
    }
    assert.equal(matches, 1, `${location}: oneOf`);
  }
  if (schema.const !== undefined) assert.deepEqual(value, schema.const, `${location}: const`);
  if (schema.enum) assert(schema.enum.includes(value), `${location}: enum`);
  if (schema.type === 'object') {
    assert(value && typeof value === 'object' && !Array.isArray(value), `${location}: object`);
    for (const key of schema.required || [])
      assert(Object.hasOwn(value, key), `${location}: missing ${key}`);
    if (schema.additionalProperties === false) {
      for (const key of Object.keys(value))
        assert(Object.hasOwn(schema.properties || {}, key), `${location}: extra ${key}`);
    }
    for (const [key, child] of Object.entries(schema.properties || {})) {
      if (Object.hasOwn(value, key)) validate(root, child, value[key], `${location}.${key}`);
    }
  } else if (schema.type === 'array') {
    assert(Array.isArray(value), `${location}: array`);
    if (schema.minItems !== undefined)
      assert(value.length >= schema.minItems, `${location}: minItems`);
    if (schema.uniqueItems)
      assert.equal(
        new Set(value.map(JSON.stringify)).size,
        value.length,
        `${location}: uniqueItems`,
      );
    for (let index = 0; index < value.length; index += 1)
      validate(root, schema.items, value[index], `${location}[${index}]`);
  } else if (schema.type === 'string') {
    assert.equal(typeof value, 'string', `${location}: string`);
    if (schema.minLength !== undefined)
      assert(value.length >= schema.minLength, `${location}: minLength`);
    if (schema.pattern) assert(new RegExp(schema.pattern).test(value), `${location}: pattern`);
    if (schema.format === 'date-time')
      assert(!Number.isNaN(Date.parse(value)), `${location}: date-time`);
  } else if (schema.type === 'integer') {
    assert(Number.isInteger(value), `${location}: integer`);
    if (schema.minimum !== undefined) assert(value >= schema.minimum, `${location}: minimum`);
    if (schema.maximum !== undefined) assert(value <= schema.maximum, `${location}: maximum`);
  } else if (schema.type === 'boolean') {
    assert.equal(typeof value, 'boolean', `${location}: boolean`);
  }
}

const snapshotSchema = load('phase-operation-snapshot.schema.json');
const legacyTransitionSchema = load('phase-transition-record.schema.json');
const transitionSchema = load('phase-transition-record-v2.schema.json');
const observationSchema = load('phase-runtime-observation.schema.json');
const evidencePolicySchema = load('phase-runtime-evidence-policy.schema.json');

const snapshot = {
  schemaVersion: 'phase-operation-snapshot/v2',
  snapshotDigest: 'sha256:snapshot0001',
  snapshot: {
    capturedAt: '2026-08-10T12:00:00+09:00',
    plan: {
      planRef: 'docs/plan/example-roadmap.md',
      planDigest: 'sha256:plan0000001',
      activePhaseId: 'phase-1',
      phaseDocumentRef: 'docs/plan/phases/phase-1.md',
      phaseDocumentDigest: 'sha256:phase000001',
      phaseRevision: 1,
      successorPhaseId: 'phase-2',
      limits: {
        activeAttemptLimit: 1,
        sameFingerprintRetryLimit: 2,
        phaseRejectionLimit: 3,
      },
    },
    phase: {
      state: 'validating',
      ownerRef: 'run:owner',
      activeAttemptIds: [],
      integrationRequired: true,
      candidateCommit: 'git:commit000001',
      candidateTree: 'git:tree00000001',
      validationState: 'running',
      integrationState: 'pending',
    },
    attempts: [
      {
        attemptId: 'attempt-1',
        taskId: 'task-1',
        phaseId: 'phase-1',
        phaseRevision: 1,
        status: 'completed',
        fingerprint: 'candidate-a',
      },
    ],
    runtime: {
      workerProjection: {
        sourceRef: 'evidence:worker-projection-1',
        sourceDigest: 'sha256:workerprojection0001',
        observedWorkerCount: 0,
        classes: {
          currentActiveOwned: 0,
          currentSettledReleasable: 0,
          currentExplicitlyRetained: 0,
          currentExternalTerminal: 0,
          currentStaleRetentionMetadata: 0,
          currentReleasePending: 0,
          currentReleaseUnknown: 0,
          currentTerminalPresenceUnknown: 0,
          otherPhase: 0,
          unboundStaleRetentionMetadata: 0,
          unboundLiveOrUnknown: 0,
        },
      },
      dirtyIntegrationPathCount: 0,
      unresolvedLifecycleEvents: 0,
      canonicalConsumerCount: 1,
      readOnlyMutationObserved: false,
      planProjectionMatches: true,
    },
    predecessorDecisions: [
      { decisionRef: 'decision:phase-0', state: 'accepted', digest: 'sha256:decision0001' },
    ],
  },
};

const transition = {
  schemaVersion: 'phase-transition-record/v2',
  transitionRef: 'decision:phase-1-accepted',
  planRef: 'docs/plan/example-roadmap.md',
  planDigest: 'sha256:plan0000001',
  phaseId: 'phase-1',
  phaseRevision: 1,
  phaseDocumentRef: 'docs/plan/phases/phase-1.md',
  phaseDocumentDigest: 'sha256:phase000001',
  fromState: 'validating',
  toState: 'accepted',
  expectedSnapshotDigest: 'sha256:snapshot0001',
  integrationDisposition: 'pending',
  hitlDisposition: 'not_required',
  candidateCommit: 'git:commit000001',
  candidateTree: 'git:tree00000001',
  validationDecisionRef: 'decision:validation-1',
  predecessorDecisionRefs: ['decision:phase-0'],
  transitionOwnerRef: 'run:owner',
  decidedAt: '2026-08-10T12:10:00+09:00',
  invalidationConditions: ['candidate tree changes', 'plan digest changes'],
  effects: {
    phaseState: 'accepted',
    successorActivation: 'none',
    taskPolicy: 'transition_only',
  },
};

validate(snapshotSchema, snapshotSchema, snapshot);
validate(transitionSchema, transitionSchema, transition);
const legacyTransition = { ...transition, schemaVersion: 'phase-transition-record/v1' };
delete legacyTransition.hitlDisposition;
validate(legacyTransitionSchema, legacyTransitionSchema, legacyTransition);
for (const example of [
  'phase-runtime-stale-retention-observation.json',
  'phase-runtime-mixed-phase-observation.json',
  'phase-runtime-unknown-release-observation.json',
]) {
  const value = JSON.parse(fs.readFileSync(path.join(packageDir, 'examples', example), 'utf8'));
  validate(observationSchema, observationSchema, value);
}
const evidencePolicy = JSON.parse(
  fs.readFileSync(
    path.join(packageDir, 'examples', 'phase-runtime-evidence-policy.example.json'),
    'utf8',
  ),
);
validate(evidencePolicySchema, evidencePolicySchema, evidencePolicy);
const unsafeEvidencePolicy = structuredClone(evidencePolicy);
unsafeEvidencePolicy.publicationPolicy.allowedContent = [
  'raw_prompt',
  'credential',
  'secret',
  'replayable_authority',
  'sanitized_summary',
];
assert.throws(
  () => validate(evidencePolicySchema, evidencePolicySchema, unsafeEvidencePolicy),
  /enum/,
);
const swappedKnowledgeLocators = structuredClone(evidencePolicy);
const artifactKnowledge = swappedKnowledgeLocators.storageSurfaces.find(
  surface => surface.id === 'artifact_knowledge',
);
const projectReference = swappedKnowledgeLocators.storageSurfaces.find(
  surface => surface.id === 'project_reference',
);
[artifactKnowledge.locator, projectReference.locator] = [
  projectReference.locator,
  artifactKnowledge.locator,
];
assert.throws(
  () => validate(evidencePolicySchema, evidencePolicySchema, swappedKnowledgeLocators),
  /oneOf/,
);

assert.throws(
  () => validate(snapshotSchema, snapshotSchema, { ...snapshot, unexpected: true }),
  /extra unexpected/,
);
const missingDigest = { ...transition };
delete missingDigest.expectedSnapshotDigest;
assert.throws(
  () => validate(transitionSchema, transitionSchema, missingDigest),
  /missing expectedSnapshotDigest/,
);

console.log('phase operation schema fixtures: ok');
