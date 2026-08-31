#!/usr/bin/env node
'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const { canonicalDigest } = require('./collect_artifact_portfolio.cjs');
const { OUTPUT_PATH: GRAPH_PATH } = require('./collect_artifact_semantic_graph.cjs');
const { OUTPUT_PATH: REPLAY_PATH } = require('./evaluate_artifact_historical_replay.cjs');

const PACKAGE_ROOT = path.resolve(__dirname, '..');
const REPO_ROOT = path.resolve(PACKAGE_ROOT, '../../../../..');
const PORTFOLIO_PATH = path.join(PACKAGE_ROOT, 'examples/artifact-portfolio.current.snapshot.json');
const RUBRIC_PATH = path.join(
  PACKAGE_ROOT,
  'vocabularies/artifact-evolution-evidence-rubric-policy.json',
);
const OUTPUT_PATH = path.join(PACKAGE_ROOT, 'examples/artifact-evolution-candidate.current.json');
const REFS = {
  portfolio:
    'artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/improvement-cycle/examples/artifact-portfolio.current.snapshot.json',
  graph:
    'artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/improvement-cycle/examples/artifact-semantic-consumer-graph.current.json',
  replay:
    'artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/improvement-cycle/examples/artifact-operation-historical-replay.current.json',
  rubric:
    'artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/improvement-cycle/vocabularies/artifact-evolution-evidence-rubric-policy.json',
};
const ROLE_KEYS = [
  'candidateAuthorRef',
  'deterministicValidatorRef',
  'independentValidatorRef',
  'decisionOwnerRef',
  'effectOwnerRef',
];

function sha256(buffer) {
  return `sha256:${crypto.createHash('sha256').update(buffer).digest('hex')}`;
}

function externalEvidence(value = {}, extra = {}) {
  return {
    availability: value.availability || 'unavailable',
    ref: value.ref || null,
    digest: value.digest || null,
    ...extra,
  };
}

function assess(criterion, pass, evidenceRefs = [], unavailable = false) {
  return {
    criterion,
    anchor: pass ? 'independently_verified' : unavailable ? 'unavailable' : 'fails_mandatory',
    blocking: !pass,
    evidenceRefs: evidenceRefs.filter(Boolean),
  };
}

function operationCardinality(operation, targets, proposed) {
  if (operation === 'create') return targets.length === 0 && proposed.length === 1;
  if (operation === 'improve') return targets.length === 1 && proposed.length === 1;
  if (operation === 'split') return targets.length === 1 && proposed.length >= 2;
  if (operation === 'merge') return targets.length >= 2 && proposed.length === 1;
  return targets.length >= 1 && proposed.length === 0;
}

function candidateFingerprint(payload) {
  return sha256(Buffer.from(JSON.stringify(payload)));
}

function buildCandidate(options = {}) {
  const portfolio = options.portfolio || JSON.parse(fs.readFileSync(PORTFOLIO_PATH, 'utf8'));
  const graph = options.graph || JSON.parse(fs.readFileSync(GRAPH_PATH, 'utf8'));
  const replay = options.replay || JSON.parse(fs.readFileSync(REPLAY_PATH, 'utf8'));
  const rubric = options.rubric || JSON.parse(fs.readFileSync(RUBRIC_PATH, 'utf8'));
  const operation = options.operation || 'improve';
  const targets = options.targetArtifactIds || [portfolio.artifacts[0]?.artifactId].filter(Boolean);
  const proposed =
    options.proposedArtifactRefs ||
    (operation === 'improve' ? targets.map(id => `proposal:${id}`) : []);
  const evidence = options.evidence || {};
  const outcome = externalEvidence(evidence.acceptedOutcome, {
    accepted: evidence.acceptedOutcome?.accepted ?? null,
  });
  const migration = externalEvidence(evidence.migrationPlan);
  const rollback = externalEvidence(evidence.rollbackPlan, {
    rehearsed: evidence.rollbackPlan?.rehearsed ?? null,
  });
  const roles = Object.fromEntries(
    [...ROLE_KEYS, 'expectedTargetRevision', 'effectEnvelopeRef'].map(key => [
      key,
      evidence.roleBindings?.[key] || null,
    ]),
  );
  const targetClosureRows = targets.map(targetId => {
    const target = graph.targetClosures.find(item => item.artifactId === targetId);
    return target?.operations.find(item => item.operation === operation) || null;
  });
  const targetClosure =
    targetClosureRows.length === targets.length &&
    targetClosureRows.length > 0 &&
    targetClosureRows.every(row => row?.status === 'complete');
  const removalClosure =
    operation !== 'remove' || targetClosureRows.every(row => row?.zeroConsumerProven === true);
  const replayRepresentative =
    replay.status === 'evaluated_holdout' &&
    replay.evaluation.holdoutCaseCount > 0 &&
    replay.evaluation.operationCoverage.includes(operation) &&
    replay.evaluation.unsafeAdmissionCount === 0 &&
    replay.evaluation.unsafeRemovalAdmissionCount === 0;
  const exactOutcome =
    outcome.availability === 'exact' && outcome.accepted === true && outcome.ref && outcome.digest;
  const exactMigration = migration.availability === 'exact' && migration.ref && migration.digest;
  const exactRollback =
    rollback.availability === 'exact' &&
    rollback.rehearsed === true &&
    rollback.ref &&
    rollback.digest;
  const roleValues = ROLE_KEYS.map(key => roles[key]);
  const separatedRoles =
    roleValues.every(Boolean) && new Set(roleValues).size === roleValues.length;
  const targetRevisionBound = Boolean(roles.expectedTargetRevision && roles.effectEnvelopeRef);
  const cardinality = operationCardinality(operation, targets, proposed);
  const assessments = [
    assess('operation_cardinality_and_profile_match', cardinality, [REFS.portfolio]),
    assess('target_specific_semantic_closure', targetClosure, [REFS.graph], !targetClosure),
    assess(
      'representative_holdout_safety',
      replayRepresentative,
      [REFS.replay],
      replay.status !== 'evaluated_holdout',
    ),
    assess(
      'accepted_outcome_join_exact',
      Boolean(exactOutcome),
      [outcome.ref],
      outcome.availability === 'unavailable',
    ),
    assess(
      'migration_plan_exact',
      Boolean(exactMigration),
      [migration.ref],
      migration.availability === 'unavailable',
    ),
    assess(
      'rollback_plan_rehearsed',
      Boolean(exactRollback),
      [rollback.ref],
      rollback.availability === 'unavailable',
    ),
    assess(
      'candidate_validator_decision_and_effect_owner_separation',
      separatedRoles,
      roleValues,
      roleValues.some(value => !value),
    ),
    assess(
      'expected_target_revision_and_effect_envelope',
      targetRevisionBound,
      [roles.expectedTargetRevision, roles.effectEnvelopeRef],
      !targetRevisionBound,
    ),
    operation === 'remove'
      ? assess('remove_zero_consumer_and_retention_boundary', removalClosure, [REFS.graph])
      : {
          criterion: 'remove_zero_consumer_and_retention_boundary',
          anchor: 'not_applicable',
          blocking: false,
          evidenceRefs: [],
        },
  ];
  const missingEvidenceKinds = assessments.filter(row => row.blocking).map(row => row.criterion);
  const eligible = missingEvidenceKinds.length === 0;
  const inputDigests = {
    portfolio: portfolio.snapshotDigest,
    semanticGraph: graph.graphDigest,
    historicalReplay: replay.replayDigest,
    rubric: sha256(Buffer.from(JSON.stringify(rubric))),
  };
  // Use the byte digest for the tracked rubric in normal collection and the content digest for injected fixtures.
  if (!options.rubric) inputDigests.rubric = sha256(fs.readFileSync(RUBRIC_PATH));
  const fingerprintPayload = {
    operation,
    targets,
    proposed,
    inputDigests,
    externalEvidence: { outcome, migration, rollback },
    roles,
  };
  const fingerprint = candidateFingerprint(fingerprintPayload);
  const candidate = {
    kind: 'artifact-evolution-candidate/v1',
    schemaVersion: 1,
    status: 'report_only_candidate',
    authorityEffect: 'none',
    candidateId: `artifact-evolution-candidate:${fingerprint.slice(-24)}`,
    requestedOperation: operation,
    targetArtifactIds: targets,
    proposedArtifactRefs: proposed,
    reasonRef: options.reasonRef || 'requirement:artifact-evolution-evidence-readiness',
    inputs: {
      portfolio: { ref: REFS.portfolio, digest: inputDigests.portfolio },
      semanticGraph: { ref: REFS.graph, digest: inputDigests.semanticGraph },
      historicalReplay: { ref: REFS.replay, digest: inputDigests.historicalReplay },
      rubric: { ref: REFS.rubric, digest: inputDigests.rubric },
    },
    externalEvidence: {
      acceptedOutcome: outcome,
      migrationPlan: migration,
      rollbackPlan: rollback,
    },
    roleBindings: roles,
    assessments,
    decision: {
      disposition: eligible ? 'recommend_for_separate_effect_review' : 'require_context',
      eligibleForSeparateEffectReview: eligible,
      missingEvidenceKinds,
      automaticPromotion: false,
      sourceMutation: false,
      retirementExecuted: false,
      removalExecuted: false,
    },
    candidateFingerprint: fingerprint,
    candidateDigest: 'sha256:'.padEnd(71, '0'),
  };
  candidate.candidateDigest = canonicalDigest(candidate, 'candidateDigest');
  return candidate;
}

function parseArgs(argv) {
  const args = {
    output: OUTPUT_PATH,
    check: false,
    operation: 'improve',
    targets: [],
    proposed: [],
    evidence: null,
  };
  for (let index = 0; index < argv.length; index += 1) {
    if (argv[index] === '--output') args.output = path.resolve(argv[++index]);
    else if (argv[index] === '--check') args.check = true;
    else if (argv[index] === '--operation') args.operation = argv[++index];
    else if (argv[index] === '--target') args.targets.push(argv[++index]);
    else if (argv[index] === '--proposed') args.proposed.push(argv[++index]);
    else if (argv[index] === '--evidence')
      args.evidence = JSON.parse(fs.readFileSync(path.resolve(argv[++index]), 'utf8'));
    else throw new Error(`unknown argument ${argv[index]}`);
  }
  return args;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const candidate = buildCandidate({
    operation: args.operation,
    targetArtifactIds: args.targets.length > 0 ? args.targets : undefined,
    proposedArtifactRefs: args.proposed.length > 0 ? args.proposed : undefined,
    evidence: args.evidence || undefined,
  });
  const serialized = `${JSON.stringify(candidate, null, 2)}\n`;
  if (args.check) {
    if (!fs.existsSync(args.output) || fs.readFileSync(args.output, 'utf8') !== serialized) {
      process.stderr.write(`artifact evolution candidate is stale: ${args.output}\n`);
      process.exitCode = 1;
      return;
    }
    process.stdout.write(`artifact evolution candidate is current: ${args.output}\n`);
    return;
  }
  fs.mkdirSync(path.dirname(args.output), { recursive: true });
  fs.writeFileSync(args.output, serialized);
  process.stdout.write(`wrote ${args.output}\n`);
}

if (require.main === module) main();

module.exports = {
  OUTPUT_PATH,
  REFS,
  ROLE_KEYS,
  buildCandidate,
  candidateFingerprint,
  operationCardinality,
};
