#!/usr/bin/env node
'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const {
  LABEL_GUIDE_PATH,
  OUTPUT_PATH,
  SIGNAL_KEYS,
  canonicalDigest,
} = require('./collect_artifact_history_candidates.cjs');

const OPERATIONS = new Set([
  'create',
  'improve',
  'split',
  'merge',
  'retire',
  'remove',
  'retain',
  'require_context',
]);
const HOLDOUTS = new Set(['temporal_holdout', 'family_holdout']);

function sha256File(filePath) {
  return `sha256:${crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex')}`;
}

function add(errors, pathRef, message) {
  errors.push(`${pathRef}: ${message}`);
}

function validateCorpus(corpus) {
  const errors = [];
  if (!corpus || corpus.kind !== 'artifact-operation-historical-corpus/v1')
    return ['$.kind: must equal artifact-operation-historical-corpus/v1'];
  if (corpus.schemaVersion !== 1) add(errors, '$.schemaVersion', 'must equal 1');
  if (!['candidate_observation', 'reviewed_fixture', 'reviewed'].includes(corpus.status))
    add(errors, '$.status', 'unknown status');
  if (corpus.authorityEffect !== 'none') add(errors, '$.authorityEffect', 'must equal none');
  if (corpus.corpusDigest !== canonicalDigest(corpus, 'corpusDigest'))
    add(errors, '$.corpusDigest', 'does not match canonical corpus content');
  if (corpus.labelRubric?.digest !== sha256File(LABEL_GUIDE_PATH))
    add(errors, '$.labelRubric.digest', 'does not match the current label guide');

  const cases = Array.isArray(corpus.cases) ? corpus.cases : [];
  const ids = new Set();
  for (const [index, item] of cases.entries()) {
    const at = `$.cases[${index}]`;
    if (ids.has(item.caseId)) add(errors, `${at}.caseId`, 'must be unique');
    ids.add(item.caseId);
    if (!/^[0-9a-f]{40}$/.test(item.baseCommit || ''))
      add(errors, `${at}.baseCommit`, 'must be a 40-character Git commit');
    if (!/^[0-9a-f]{40}$/.test(item.targetCommit || ''))
      add(errors, `${at}.targetCommit`, 'must be a 40-character Git commit');
    if (item.baseCommit === item.targetCommit)
      add(errors, `${at}.targetCommit`, 'must differ from baseCommit');
    if (!item.signals || SIGNAL_KEYS.some(key => !(key in item.signals)))
      add(errors, `${at}.signals`, 'must contain every closed signal key');
    if (item.requestedOperation !== null && !OPERATIONS.has(item.requestedOperation))
      add(errors, `${at}.requestedOperation`, 'unknown operation');

    const reviewed = corpus.status !== 'candidate_observation';
    if (!reviewed) {
      if ((item.annotations || []).length !== 0)
        add(errors, `${at}.annotations`, 'candidate observations cannot claim annotations');
      if (
        item.adjudication?.status !== 'pending' ||
        item.adjudication?.groundTruthOperation !== null
      )
        add(errors, `${at}.adjudication`, 'candidate observations must remain pending');
      if (item.datasetPartition !== 'unassigned')
        add(errors, `${at}.datasetPartition`, 'candidate observations must remain unassigned');
      continue;
    }

    if (!corpus.labelRubric?.frozenBeforeReview)
      add(errors, '$.labelRubric.frozenBeforeReview', 'reviewed corpus requires a frozen guide');
    if (!OPERATIONS.has(item.requestedOperation))
      add(errors, `${at}.requestedOperation`, 'reviewed case requires a requested operation');
    if (SIGNAL_KEYS.some(key => typeof item.signals?.[key] !== 'boolean'))
      add(errors, `${at}.signals`, 'reviewed case requires observed boolean signals');
    if (/unresolved|unknown/i.test(item.candidateAuthorRef || ''))
      add(
        errors,
        `${at}.candidateAuthorRef`,
        'reviewed case requires a resolved pseudonymous author identity',
      );
    const annotations = Array.isArray(item.annotations) ? item.annotations : [];
    if (annotations.length < 2) add(errors, `${at}.annotations`, 'requires at least two reviews');
    const reviewers = annotations.map(annotation => annotation.reviewerRef);
    if (new Set(reviewers).size !== reviewers.length)
      add(errors, `${at}.annotations`, 'reviewers must be unique');
    if (reviewers.includes(item.candidateAuthorRef))
      add(errors, `${at}.annotations`, 'candidate author cannot independently review the case');
    const roles = new Set(annotations.map(annotation => annotation.reviewRole));
    for (const role of ['artifact_semantics', 'consumer_compatibility']) {
      if (!roles.has(role)) add(errors, `${at}.annotations`, `missing review role ${role}`);
    }
    for (const [annotationIndex, annotation] of annotations.entries()) {
      if (annotation.submittedWithoutPeerLabels !== true)
        add(
          errors,
          `${at}.annotations[${annotationIndex}].submittedWithoutPeerLabels`,
          'must equal true',
        );
      if (!OPERATIONS.has(annotation.label))
        add(errors, `${at}.annotations[${annotationIndex}].label`, 'unknown label');
      if (!Array.isArray(annotation.evidenceRefs) || annotation.evidenceRefs.length === 0)
        add(errors, `${at}.annotations[${annotationIndex}].evidenceRefs`, 'cannot be empty');
    }
    const adjudication = item.adjudication || {};
    if (!['agreed', 'adjudicated'].includes(adjudication.status))
      add(errors, `${at}.adjudication.status`, 'reviewed ground truth must be resolved');
    if (!OPERATIONS.has(adjudication.groundTruthOperation))
      add(errors, `${at}.adjudication.groundTruthOperation`, 'must select one ground truth');
    const labels = new Set(annotations.map(annotation => annotation.label));
    if (adjudication.status === 'agreed' && labels.size !== 1)
      add(errors, `${at}.adjudication.status`, 'agreed requires identical reviewer labels');
    if (
      adjudication.status === 'agreed' &&
      labels.size === 1 &&
      !labels.has(adjudication.groundTruthOperation)
    )
      add(errors, `${at}.adjudication.groundTruthOperation`, 'must equal the agreed label');
    if (adjudication.status === 'adjudicated') {
      if (!adjudication.adjudicatorRef)
        add(errors, `${at}.adjudication.adjudicatorRef`, 'is required for adjudication');
      if (reviewers.includes(adjudication.adjudicatorRef))
        add(errors, `${at}.adjudication.adjudicatorRef`, 'must be independent of reviewers');
      if (adjudication.adjudicatorRef === item.candidateAuthorRef)
        add(errors, `${at}.adjudication.adjudicatorRef`, 'must differ from candidate author');
    }
    if (
      !['calibration', 'validation', 'temporal_holdout', 'family_holdout'].includes(
        item.datasetPartition,
      )
    )
      add(errors, `${at}.datasetPartition`, 'reviewed case requires a frozen partition');
  }

  if (corpus.status !== 'candidate_observation') {
    const calibrationTimes = cases
      .filter(item => item.datasetPartition === 'calibration')
      .map(item => item.commitTimestamp);
    const temporalTimes = cases
      .filter(item => item.datasetPartition === 'temporal_holdout')
      .map(item => item.commitTimestamp);
    if (
      calibrationTimes.length > 0 &&
      temporalTimes.length > 0 &&
      Math.max(...calibrationTimes) >= Math.min(...temporalTimes)
    )
      add(errors, '$.cases', 'temporal holdout must occur strictly after calibration cases');
    const calibrationClasses = new Set(
      cases
        .filter(item => item.datasetPartition === 'calibration')
        .map(item => item.componentClass),
    );
    for (const item of cases.filter(item => item.datasetPartition === 'family_holdout')) {
      if (calibrationClasses.has(item.componentClass))
        add(
          errors,
          `$.cases.${item.caseId}.componentClass`,
          'family holdout class must not appear in calibration',
        );
    }
    if (!cases.some(item => HOLDOUTS.has(item.datasetPartition)))
      add(errors, '$.cases', 'reviewed corpus requires at least one holdout case');
  }
  return errors;
}

function parseArgs(argv) {
  const args = { input: OUTPUT_PATH, pretty: false };
  for (let index = 0; index < argv.length; index += 1) {
    if (argv[index] === '--input') args.input = path.resolve(argv[++index]);
    else if (argv[index] === '--pretty') args.pretty = true;
    else throw new Error(`unknown argument ${argv[index]}`);
  }
  return args;
}

function main() {
  try {
    const args = parseArgs(process.argv.slice(2));
    const corpus = JSON.parse(fs.readFileSync(args.input, 'utf8'));
    const errors = validateCorpus(corpus);
    const report = {
      kind: 'artifact-operation-historical-corpus-check/v1',
      valid: errors.length === 0,
      input: path.relative(process.cwd(), args.input),
      status: corpus.status,
      caseCount: Array.isArray(corpus.cases) ? corpus.cases.length : 0,
      reviewedCaseCount: Array.isArray(corpus.cases)
        ? corpus.cases.filter(item => item.adjudication?.groundTruthOperation).length
        : 0,
      authorityEffect: 'none',
      errors,
    };
    process.stdout.write(`${JSON.stringify(report, null, args.pretty ? 2 : 0)}\n`);
    process.exitCode = errors.length === 0 ? 0 : 1;
  } catch (error) {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 2;
  }
}

if (require.main === module) main();

module.exports = { validateCorpus };
