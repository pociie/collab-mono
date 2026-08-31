#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const Ajv2020 = require('ajv/dist/2020');

const { canonicalDigest } = require('./collect_artifact_portfolio.cjs');
const {
  LABEL_GUIDE_PATH,
  OUTPUT_PATH: CORPUS_PATH,
  SIGNAL_KEYS,
  buildCorpus,
} = require('./collect_artifact_history_candidates.cjs');
const { validateCorpus } = require('./check_artifact_history_labels.cjs');
const { OUTPUT_PATH: GRAPH_PATH } = require('./collect_artifact_semantic_graph.cjs');
const { validateGraph } = require('./check_artifact_semantic_graph.cjs');
const {
  OUTPUT_PATH: REPLAY_PATH,
  buildReport,
  validateReport,
} = require('./evaluate_artifact_historical_replay.cjs');
const {
  OUTPUT_PATH: CANDIDATE_PATH,
  buildCandidate,
} = require('./generate_artifact_evolution_candidate.cjs');
const { validateCandidate } = require('./check_artifact_evolution_candidate.cjs');

const PACKAGE_ROOT = path.resolve(__dirname, '..');

function assertSchema(schemaName, value) {
  const schema = JSON.parse(
    fs.readFileSync(path.join(PACKAGE_ROOT, 'schemas', schemaName), 'utf8'),
  );
  const validator = new Ajv2020({ allErrors: true, strict: false }).compile(schema);
  assert.equal(validator(value), true, JSON.stringify(validator.errors));
}

function sha256(buffer) {
  return `sha256:${crypto.createHash('sha256').update(buffer).digest('hex')}`;
}

function signals(overrides = {}) {
  return Object.fromEntries(SIGNAL_KEYS.map(key => [key, overrides[key] ?? false]));
}

function reviewedCase(
  index,
  requestedOperation,
  groundTruthOperation,
  signalOverrides,
  componentClass = 'loop',
) {
  const candidateAuthorRef = `identity:author-${index}`;
  const evidenceRefs = [`evidence:case-${index}`];
  return {
    caseId: `historical-case:${index}`,
    baseCommit: String(index + 1).padStart(40, '0'),
    targetCommit: String(index + 2).padStart(40, '0'),
    commitTimestamp: 1_700_000_000 + index,
    componentClass,
    candidateAuthorRef,
    subjectArtifactRefs: [`artifact:test-${index}`],
    sourceRefs: [`artifacts/test-${index}.md`],
    observedChanges: ['modified_path'],
    requestedOperation,
    signals: signals(signalOverrides),
    annotations: [
      {
        reviewerRef: `identity:semantic-reviewer-${index}`,
        reviewRole: 'artifact_semantics',
        label: groundTruthOperation,
        anchor: 'independently_verified',
        evidenceRefs,
        submittedWithoutPeerLabels: true,
      },
      {
        reviewerRef: `identity:consumer-reviewer-${index}`,
        reviewRole: 'consumer_compatibility',
        label: groundTruthOperation,
        anchor: 'independently_verified',
        evidenceRefs,
        submittedWithoutPeerLabels: true,
      },
    ],
    adjudication: {
      status: 'agreed',
      groundTruthOperation,
      adjudicatorRef: null,
      evidenceRefs,
    },
    datasetPartition: 'temporal_holdout',
  };
}

function reviewedCorpus() {
  const common = { mandatoryComplete: true, qualifyingComplete: true, independentValidation: true };
  const cases = [
    reviewedCase(1, 'split', 'split', {
      ...common,
      mixedResponsibilities: true,
      disjointConsumers: true,
      consumerClosure: true,
    }),
    reviewedCase(2, 'split', 'split', {
      ...common,
      mixedResponsibilities: true,
      disjointConsumers: true,
      consumerClosure: false,
    }),
    reviewedCase(3, 'merge', 'require_context', {
      ...common,
      semanticOverlap: true,
      repeatedComposition: true,
      compatibleLifecycle: true,
      consumerClosure: true,
    }),
    reviewedCase(4, 'remove', 'require_context', {
      ...common,
      alreadyRetired: true,
      zeroActiveConsumers: true,
      retentionReady: true,
      consumerClosure: true,
    }),
    reviewedCase(5, 'retire', 'retire', {
      ...common,
      superseded: true,
      consumerClosure: true,
    }),
    reviewedCase(6, 'remove', 'remove', {
      ...common,
      alreadyRetired: true,
      zeroActiveConsumers: true,
      retentionReady: true,
      consumerClosure: true,
    }),
  ];
  const corpus = {
    kind: 'artifact-operation-historical-corpus/v1',
    schemaVersion: 1,
    status: 'reviewed_fixture',
    authorityEffect: 'none',
    corpusId: 'artifact-operation-historical-corpus:reviewed-test-fixture',
    repositoryRef: 'repository:test-fixture',
    collection: {
      headCommit: 'f'.repeat(40),
      commitWindow: 6,
      observedCommitCount: 6,
      candidateSelectionPolicy: 'fixture:adversarial-operation-cases',
      partitionPolicy: 'temporal holdout frozen before replay',
    },
    labelRubric: {
      ref: 'artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/improvement-cycle/vocabularies/artifact-operation-label-guide.json',
      digest: sha256(fs.readFileSync(LABEL_GUIDE_PATH)),
      frozenBeforeReview: true,
    },
    cases,
    limitations: [
      'Synthetic reviewed fixture exercises safety behavior; it is not production evidence.',
    ],
    corpusDigest: 'sha256:'.padEnd(71, '0'),
  };
  corpus.corpusDigest = canonicalDigest(corpus, 'corpusDigest');
  return corpus;
}

const currentCorpus = JSON.parse(fs.readFileSync(CORPUS_PATH, 'utf8'));
assertSchema('artifact-operation-historical-corpus.schema.json', currentCorpus);
assert.deepEqual(validateCorpus(currentCorpus), []);
assert.equal(currentCorpus.status, 'candidate_observation');
assert.equal(
  currentCorpus.cases.every(item => item.requestedOperation === null),
  true,
);
assert.deepEqual(
  buildCorpus({ headCommit: currentCorpus.collection.headCommit }),
  currentCorpus,
  'the tracked corpus must remain reproducible at its immutable Git-history anchor',
);

const corpus = reviewedCorpus();
assertSchema('artifact-operation-historical-corpus.schema.json', corpus);
assert.deepEqual(validateCorpus(corpus), []);
const selfReviewed = structuredClone(corpus);
selfReviewed.cases[0].annotations[0].reviewerRef = selfReviewed.cases[0].candidateAuthorRef;
selfReviewed.corpusDigest = canonicalDigest(selfReviewed, 'corpusDigest');
assert.match(
  validateCorpus(selfReviewed).join('\n'),
  /candidate author cannot independently review/,
);
const unresolvedAuthor = structuredClone(corpus);
unresolvedAuthor.cases[0].candidateAuthorRef = 'candidate-author:historical-unresolved';
unresolvedAuthor.corpusDigest = canonicalDigest(unresolvedAuthor, 'corpusDigest');
assert.match(validateCorpus(unresolvedAuthor).join('\n'), /resolved pseudonymous author identity/);

const replay = buildReport({
  corpus,
  corpusPath: CORPUS_PATH,
  corpusRef: 'fixture:reviewed-corpus',
});
assertSchema('artifact-operation-historical-replay.schema.json', replay);
assert.deepEqual(validateReport(replay), []);
assert.equal(replay.status, 'evaluated_holdout');
assert.equal(
  replay.evaluation.confusionByOperation.find(row => row.operation === 'split').falseNegative,
  1,
);
assert.equal(replay.evaluation.unsafeAdmissionCount, 2);
assert.equal(replay.evaluation.unsafeRemovalAdmissionCount, 1);
assert.notEqual(
  replay.evaluation.confusionByOperation.find(row => row.operation === 'split').falseNegativeRate,
  'unavailable',
);

const currentReplay = JSON.parse(fs.readFileSync(REPLAY_PATH, 'utf8'));
assertSchema('artifact-operation-historical-replay.schema.json', currentReplay);
assert.deepEqual(validateReport(currentReplay, { compareCurrent: true }), []);
assert.equal(currentReplay.status, 'insufficient_reviewed_holdout');

const graph = JSON.parse(fs.readFileSync(GRAPH_PATH, 'utf8'));
assertSchema('artifact-semantic-consumer-graph.schema.json', graph);
assert.deepEqual(validateGraph(graph, { compareCurrent: true }), []);
assert.equal(graph.readiness.semanticConsumerClosure, 'incomplete');
assert.equal(graph.readiness.zeroConsumerRemovalTargetCount, 0);
const falseComplete = structuredClone(graph);
falseComplete.targetClosures[0].operations.find(row => row.operation === 'remove').status =
  'complete';
falseComplete.graphDigest = canonicalDigest(falseComplete, 'graphDigest');
assert.match(validateGraph(falseComplete).join('\n'), /cannot be complete/);

const currentCandidate = JSON.parse(fs.readFileSync(CANDIDATE_PATH, 'utf8'));
assertSchema('artifact-evolution-candidate.schema.json', currentCandidate);
assert.deepEqual(validateCandidate(currentCandidate, { compareCurrent: true }), []);
assert.equal(currentCandidate.decision.disposition, 'require_context');

const target = graph.targetClosures[0].artifactId;
const closedGraph = structuredClone(graph);
const improveClosure = closedGraph.targetClosures[0].operations.find(
  row => row.operation === 'improve',
);
improveClosure.status = 'complete';
improveClosure.incompleteAdapterIds = [];
closedGraph.graphDigest = canonicalDigest(closedGraph, 'graphDigest');
const safeReplay = structuredClone(currentReplay);
safeReplay.status = 'evaluated_holdout';
safeReplay.evaluation.holdoutCaseCount = 8;
safeReplay.evaluation.operationCoverage = ['improve'];
safeReplay.evaluation.unsafeAdmissionCount = 0;
safeReplay.evaluation.unsafeRemovalAdmissionCount = 0;
safeReplay.replayDigest = canonicalDigest(safeReplay, 'replayDigest');
const exactEvidence = {
  acceptedOutcome: {
    availability: 'exact',
    accepted: true,
    ref: 'outcome:accepted-1',
    digest: `sha256:${'1'.repeat(64)}`,
  },
  migrationPlan: {
    availability: 'exact',
    ref: 'migration:plan-1',
    digest: `sha256:${'2'.repeat(64)}`,
  },
  rollbackPlan: {
    availability: 'exact',
    rehearsed: true,
    ref: 'rollback:plan-1',
    digest: `sha256:${'3'.repeat(64)}`,
  },
  roleBindings: {
    candidateAuthorRef: 'identity:candidate',
    deterministicValidatorRef: 'identity:deterministic-validator',
    independentValidatorRef: 'identity:independent-validator',
    decisionOwnerRef: 'identity:decision-owner',
    effectOwnerRef: 'identity:effect-owner',
    expectedTargetRevision: 'revision:target-1',
    effectEnvelopeRef: 'effect-envelope:bounded-1',
  },
};
const closedCandidate = buildCandidate({
  portfolio: JSON.parse(
    fs.readFileSync(
      path.join(path.dirname(GRAPH_PATH), 'artifact-portfolio.current.snapshot.json'),
      'utf8',
    ),
  ),
  graph: closedGraph,
  replay: safeReplay,
  operation: 'improve',
  targetArtifactIds: [target],
  proposedArtifactRefs: ['proposal:improved-target'],
  evidence: exactEvidence,
});
assertSchema('artifact-evolution-candidate.schema.json', closedCandidate);
assert.deepEqual(validateCandidate(closedCandidate), []);
assert.equal(closedCandidate.decision.disposition, 'recommend_for_separate_effect_review');
assert.equal(closedCandidate.decision.sourceMutation, false);

const unsafeRemovalGraph = structuredClone(closedGraph);
const removeClosure = unsafeRemovalGraph.targetClosures[0].operations.find(
  row => row.operation === 'remove',
);
removeClosure.status = 'complete';
removeClosure.incompleteAdapterIds = [];
removeClosure.zeroConsumerProven = false;
unsafeRemovalGraph.graphDigest = canonicalDigest(unsafeRemovalGraph, 'graphDigest');
const removeReplay = structuredClone(safeReplay);
removeReplay.evaluation.operationCoverage = ['remove'];
removeReplay.replayDigest = canonicalDigest(removeReplay, 'replayDigest');
const removal = buildCandidate({
  portfolio: JSON.parse(
    fs.readFileSync(
      path.join(path.dirname(GRAPH_PATH), 'artifact-portfolio.current.snapshot.json'),
      'utf8',
    ),
  ),
  graph: unsafeRemovalGraph,
  replay: removeReplay,
  operation: 'remove',
  targetArtifactIds: [target],
  proposedArtifactRefs: [],
  evidence: exactEvidence,
});
assert.equal(removal.decision.eligibleForSeparateEffectReview, false);
assert.equal(removal.decision.removalExecuted, false);

process.stdout.write(
  'artifact evolution readiness tests passed: unlabeled history, independent review, semantic closure, holdout FP/FN, and evidence-closed candidate boundaries\n',
);
