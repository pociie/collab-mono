#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const { canonicalDigest } = require('./collect_artifact_portfolio.cjs');
const {
  OUTPUT_PATH,
  ROLE_KEYS,
  buildCandidate,
  candidateFingerprint,
  operationCardinality,
} = require('./generate_artifact_evolution_candidate.cjs');

function validateCandidate(candidate, options = {}) {
  const errors = [];
  const add = (at, message) => errors.push(`${at}: ${message}`);
  if (candidate.kind !== 'artifact-evolution-candidate/v1')
    return ['$.kind: must equal artifact-evolution-candidate/v1'];
  if (candidate.status !== 'report_only_candidate')
    add('$.status', 'must remain report_only_candidate');
  if (candidate.authorityEffect !== 'none') add('$.authorityEffect', 'must equal none');
  if (candidate.candidateDigest !== canonicalDigest(candidate, 'candidateDigest'))
    add('$.candidateDigest', 'does not match canonical candidate content');
  const expectedFingerprint = candidateFingerprint({
    operation: candidate.requestedOperation,
    targets: candidate.targetArtifactIds,
    proposed: candidate.proposedArtifactRefs,
    inputDigests: {
      portfolio: candidate.inputs?.portfolio?.digest,
      semanticGraph: candidate.inputs?.semanticGraph?.digest,
      historicalReplay: candidate.inputs?.historicalReplay?.digest,
      rubric: candidate.inputs?.rubric?.digest,
    },
    externalEvidence: {
      outcome: candidate.externalEvidence?.acceptedOutcome,
      migration: candidate.externalEvidence?.migrationPlan,
      rollback: candidate.externalEvidence?.rollbackPlan,
    },
    roles: candidate.roleBindings,
  });
  if (candidate.candidateFingerprint !== expectedFingerprint)
    add('$.candidateFingerprint', 'does not bind the candidate inputs and evidence');
  if (
    !operationCardinality(
      candidate.requestedOperation,
      candidate.targetArtifactIds || [],
      candidate.proposedArtifactRefs || [],
    )
  )
    add('$.requestedOperation', 'target and proposed cardinality do not match operation');
  const roles = ROLE_KEYS.map(key => candidate.roleBindings?.[key]).filter(Boolean);
  if (roles.length > 0 && new Set(roles).size !== roles.length)
    add(
      '$.roleBindings',
      'candidate, validators, decision owner, and effect owner must be distinct',
    );
  const blocked = (candidate.assessments || []).filter(row => row.blocking);
  const eligible = candidate.decision?.eligibleForSeparateEffectReview === true;
  if (
    eligible &&
    (candidate.assessments || []).some(
      row => !['independently_verified', 'not_applicable'].includes(row.anchor),
    )
  )
    add('$.assessments', 'eligible candidate requires independently verified mandatory criteria');
  if (eligible && blocked.length > 0)
    add('$.decision.eligibleForSeparateEffectReview', 'cannot be true with blocking criteria');
  if (eligible && candidate.decision?.disposition !== 'recommend_for_separate_effect_review')
    add('$.decision.disposition', 'eligible candidate requires separate-effect-review disposition');
  if (!eligible && candidate.decision?.disposition !== 'require_context')
    add('$.decision.disposition', 'ineligible candidate must require context');
  const effectFlags = [
    'automaticPromotion',
    'sourceMutation',
    'retirementExecuted',
    'removalExecuted',
  ];
  for (const key of effectFlags)
    if (candidate.decision?.[key] !== false) add(`$.decision.${key}`, 'must equal false');
  if (candidate.requestedOperation === 'remove' && eligible) {
    const removal = candidate.assessments.find(
      row => row.criterion === 'remove_zero_consumer_and_retention_boundary',
    );
    if (!removal || removal.anchor !== 'independently_verified')
      add(
        '$.assessments.remove_zero_consumer_and_retention_boundary',
        'eligible removal requires independently verified closure',
      );
  }
  if (eligible) {
    const outcome = candidate.externalEvidence?.acceptedOutcome;
    const migration = candidate.externalEvidence?.migrationPlan;
    const rollback = candidate.externalEvidence?.rollbackPlan;
    if (
      outcome?.availability !== 'exact' ||
      outcome?.accepted !== true ||
      !outcome.ref ||
      !outcome.digest
    )
      add(
        '$.externalEvidence.acceptedOutcome',
        'eligible candidate requires an exact accepted outcome',
      );
    if (migration?.availability !== 'exact' || !migration.ref || !migration.digest)
      add(
        '$.externalEvidence.migrationPlan',
        'eligible candidate requires an exact migration plan',
      );
    if (
      rollback?.availability !== 'exact' ||
      rollback?.rehearsed !== true ||
      !rollback.ref ||
      !rollback.digest
    )
      add(
        '$.externalEvidence.rollbackPlan',
        'eligible candidate requires an exact rehearsed rollback plan',
      );
    if (
      roles.length !== ROLE_KEYS.length ||
      !candidate.roleBindings?.expectedTargetRevision ||
      !candidate.roleBindings?.effectEnvelopeRef
    )
      add(
        '$.roleBindings',
        'eligible candidate requires all separated roles and an exact effect boundary',
      );
  }
  if (options.compareCurrent && JSON.stringify(candidate) !== JSON.stringify(buildCandidate()))
    add('$', 'candidate is stale relative to current inputs');
  return errors;
}

function main() {
  try {
    const argv = process.argv.slice(2);
    let input = OUTPUT_PATH;
    let pretty = false;
    let compareCurrent = true;
    for (let index = 0; index < argv.length; index += 1) {
      if (argv[index] === '--input') input = path.resolve(argv[++index]);
      else if (argv[index] === '--pretty') pretty = true;
      else if (argv[index] === '--no-current-compare') compareCurrent = false;
      else throw new Error(`unknown argument ${argv[index]}`);
    }
    const candidate = JSON.parse(fs.readFileSync(input, 'utf8'));
    const errors = validateCandidate(candidate, { compareCurrent });
    process.stdout.write(
      `${JSON.stringify({ kind: 'artifact-evolution-candidate-check/v1', valid: errors.length === 0, eligibleForSeparateEffectReview: candidate.decision?.eligibleForSeparateEffectReview, authorityEffect: 'none', errors }, null, pretty ? 2 : 0)}\n`,
    );
    process.exitCode = errors.length === 0 ? 0 : 1;
  } catch (error) {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 2;
  }
}

if (require.main === module) main();

module.exports = { validateCandidate };
