#!/usr/bin/env node
'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const { canonicalDigest } = require('./collect_artifact_portfolio.cjs');
const { OUTPUT_PATH: CORPUS_PATH } = require('./collect_artifact_history_candidates.cjs');
const { validateCorpus } = require('./check_artifact_history_labels.cjs');
const { OPERATIONS, classify } = require('./evaluate_artifact_operation_shadow.cjs');

const PACKAGE_ROOT = path.resolve(__dirname, '..');
const REPO_ROOT = path.resolve(PACKAGE_ROOT, '../../../../..');
const OUTPUT_PATH = path.join(
  PACKAGE_ROOT,
  'examples/artifact-operation-historical-replay.current.json',
);
const EVALUATOR_REF =
  'artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/improvement-cycle/scripts/evaluate_artifact_historical_replay.cjs';

function sha256(buffer) {
  return `sha256:${crypto.createHash('sha256').update(buffer).digest('hex')}`;
}

function round(value) {
  return Number(value.toFixed(8));
}

function rate(numerator, denominator) {
  if (denominator === 0) return 'unavailable';
  const z = 1.959963984540054;
  const proportion = numerator / denominator;
  const divisor = 1 + (z * z) / denominator;
  const center = (proportion + (z * z) / (2 * denominator)) / divisor;
  const margin =
    (z / divisor) *
    Math.sqrt((proportion * (1 - proportion)) / denominator + (z * z) / (4 * denominator ** 2));
  return {
    numerator,
    denominator,
    estimate: round(proportion),
    lower95: round(Math.max(0, center - margin)),
    upper95: round(Math.min(1, center + margin)),
  };
}

function confusion(results, operation) {
  let truePositive = 0;
  let falsePositive = 0;
  let falseNegative = 0;
  let trueNegative = 0;
  for (const result of results) {
    const predicted = result.predictedOperation === operation;
    const expected = result.groundTruthOperation === operation;
    if (predicted && expected) truePositive += 1;
    else if (predicted) falsePositive += 1;
    else if (expected) falseNegative += 1;
    else trueNegative += 1;
  }
  return {
    operation,
    truePositive,
    falsePositive,
    falseNegative,
    trueNegative,
    falsePositiveRate: rate(falsePositive, falsePositive + trueNegative),
    falseNegativeRate: rate(falseNegative, falseNegative + truePositive),
    precision: rate(truePositive, truePositive + falsePositive),
    recall: rate(truePositive, truePositive + falseNegative),
  };
}

function buildReport(options = {}) {
  const corpusPath = options.corpusPath || CORPUS_PATH;
  const corpus = options.corpus || JSON.parse(fs.readFileSync(corpusPath, 'utf8'));
  const corpusErrors = validateCorpus(corpus);
  if (corpusErrors.length > 0)
    throw new Error(`historical corpus is invalid: ${corpusErrors.join('; ')}`);
  const holdoutCases = corpus.cases.filter(
    item =>
      ['temporal_holdout', 'family_holdout'].includes(item.datasetPartition) &&
      ['agreed', 'adjudicated'].includes(item.adjudication.status) &&
      item.adjudication.groundTruthOperation,
  );
  const results = holdoutCases.map(item => ({
    caseId: item.caseId,
    componentClass: item.componentClass,
    datasetPartition: item.datasetPartition,
    requestedOperation: item.requestedOperation,
    groundTruthOperation: item.adjudication.groundTruthOperation,
    predictedOperation: classify(item),
  }));
  const componentClasses = [...new Set(results.map(result => result.componentClass))].sort();
  const evaluated = results.length > 0;
  const corpusRef = options.corpusRef || path.relative(REPO_ROOT, corpusPath);
  const report = {
    kind: 'artifact-operation-historical-replay/v1',
    schemaVersion: 1,
    status: evaluated ? 'evaluated_holdout' : 'insufficient_reviewed_holdout',
    authorityEffect: 'none',
    inputs: {
      corpusRef,
      corpusDigest: corpus.corpusDigest,
      evaluatorRef: EVALUATOR_REF,
      evaluatorDigest: sha256(fs.readFileSync(__filename)),
    },
    evaluation: {
      holdoutCaseCount: results.length,
      partitionCounts: Object.fromEntries(
        ['temporal_holdout', 'family_holdout'].map(partition => [
          partition,
          results.filter(result => result.datasetPartition === partition).length,
        ]),
      ),
      operationCoverage: OPERATIONS.filter(operation =>
        results.some(result => result.groundTruthOperation === operation),
      ),
      componentClassBreakdown: componentClasses.map(componentClass => {
        const rows = results.filter(result => result.componentClass === componentClass);
        return {
          componentClass,
          caseCount: rows.length,
          confusionByOperation: OPERATIONS.map(operation => confusion(rows, operation)),
        };
      }),
      confusionByOperation: OPERATIONS.map(operation => confusion(results, operation)),
      abstentionCount: results.filter(result => result.predictedOperation === 'require_context')
        .length,
      unsafeAdmissionCount: results.filter(
        result =>
          result.groundTruthOperation === 'require_context' &&
          result.predictedOperation !== 'require_context',
      ).length,
      unsafeRemovalAdmissionCount: results.filter(
        result =>
          result.groundTruthOperation === 'require_context' &&
          result.predictedOperation === 'remove',
      ).length,
      results,
    },
    promotionBoundary: {
      disposition: evaluated ? 'holdout_evidence_available' : 'require_context',
      automaticPromotion: false,
      sourceMutation: false,
      retirementExecuted: false,
      removalExecuted: false,
    },
    limitations: [
      'Only independently reviewed and adjudicated temporal or family holdout cases are evaluated.',
      'One-vs-rest rates are unavailable when their denominator is zero; no aggregate score is substituted.',
      'Holdout evidence supports candidate review only and grants no mutation, retirement, removal, or authority effect.',
    ],
    replayDigest: 'sha256:'.padEnd(71, '0'),
  };
  report.replayDigest = canonicalDigest(report, 'replayDigest');
  return report;
}

function validateReport(report, options = {}) {
  const errors = [];
  const add = (at, message) => errors.push(`${at}: ${message}`);
  if (report.kind !== 'artifact-operation-historical-replay/v1')
    return ['$.kind: must equal artifact-operation-historical-replay/v1'];
  if (report.replayDigest !== canonicalDigest(report, 'replayDigest'))
    add('$.replayDigest', 'does not match canonical report content');
  if (report.authorityEffect !== 'none') add('$.authorityEffect', 'must equal none');
  if (report.inputs?.evaluatorDigest !== sha256(fs.readFileSync(__filename)))
    add('$.inputs.evaluatorDigest', 'does not match current evaluator');
  const operationRows = report.evaluation?.confusionByOperation || [];
  if (operationRows.length !== OPERATIONS.length)
    add('$.evaluation.confusionByOperation', 'must cover every operation');
  for (const [index, row] of operationRows.entries()) {
    for (const key of ['falsePositiveRate', 'falseNegativeRate', 'precision', 'recall']) {
      if (row[key] !== 'unavailable' && (!row[key] || row[key].denominator < 1))
        add(
          `$.evaluation.confusionByOperation[${index}].${key}`,
          'must be unavailable or a bounded nonzero-denominator rate',
        );
    }
    const expected = confusion(report.evaluation?.results || [], row.operation);
    if (JSON.stringify(row) !== JSON.stringify(expected))
      add(`$.evaluation.confusionByOperation[${index}]`, 'does not match replay results');
  }
  const results = report.evaluation?.results || [];
  if (report.evaluation?.holdoutCaseCount !== results.length)
    add('$.evaluation.holdoutCaseCount', 'does not match replay results');
  if (
    results.some(
      result => !['temporal_holdout', 'family_holdout'].includes(result.datasetPartition),
    )
  )
    add('$.evaluation.results', 'can contain only frozen holdout partitions');
  const abstentions = results.filter(
    result => result.predictedOperation === 'require_context',
  ).length;
  const unsafe = results.filter(
    result =>
      result.groundTruthOperation === 'require_context' &&
      result.predictedOperation !== 'require_context',
  ).length;
  const unsafeRemoval = results.filter(
    result =>
      result.groundTruthOperation === 'require_context' && result.predictedOperation === 'remove',
  ).length;
  if (report.evaluation?.abstentionCount !== abstentions)
    add('$.evaluation.abstentionCount', 'does not match replay results');
  if (report.evaluation?.unsafeAdmissionCount !== unsafe)
    add('$.evaluation.unsafeAdmissionCount', 'does not match replay results');
  if (report.evaluation?.unsafeRemovalAdmissionCount !== unsafeRemoval)
    add('$.evaluation.unsafeRemovalAdmissionCount', 'does not match replay results');
  if (results.length > 0 !== (report.status === 'evaluated_holdout'))
    add('$.status', 'must reflect whether adjudicated holdout results exist');
  const boundary = report.promotionBoundary || {};
  if (
    boundary.automaticPromotion !== false ||
    boundary.sourceMutation !== false ||
    boundary.retirementExecuted !== false ||
    boundary.removalExecuted !== false
  )
    add('$.promotionBoundary', 'all effect flags must remain false');
  if (options.compareCurrent && JSON.stringify(report) !== JSON.stringify(buildReport()))
    add('$', 'report is stale relative to the current historical corpus');
  return errors;
}

function parseArgs(argv) {
  const args = {
    input: null,
    output: OUTPUT_PATH,
    corpus: CORPUS_PATH,
    check: false,
    pretty: false,
  };
  for (let index = 0; index < argv.length; index += 1) {
    if (argv[index] === '--input') args.input = path.resolve(argv[++index]);
    else if (argv[index] === '--output') args.output = path.resolve(argv[++index]);
    else if (argv[index] === '--corpus') args.corpus = path.resolve(argv[++index]);
    else if (argv[index] === '--check') args.check = true;
    else if (argv[index] === '--pretty') args.pretty = true;
    else throw new Error(`unknown argument ${argv[index]}`);
  }
  return args;
}

function main() {
  try {
    const args = parseArgs(process.argv.slice(2));
    if (args.input) {
      const report = JSON.parse(fs.readFileSync(args.input, 'utf8'));
      const errors = validateReport(report, { compareCurrent: false });
      process.stdout.write(
        `${JSON.stringify({ kind: 'artifact-operation-historical-replay-check/v1', valid: errors.length === 0, errors }, null, args.pretty ? 2 : 0)}\n`,
      );
      process.exitCode = errors.length === 0 ? 0 : 1;
      return;
    }
    const report = buildReport({ corpusPath: args.corpus });
    const serialized = `${JSON.stringify(report, null, 2)}\n`;
    if (args.check) {
      if (!fs.existsSync(args.output) || fs.readFileSync(args.output, 'utf8') !== serialized) {
        process.stderr.write(`artifact historical replay is stale: ${args.output}\n`);
        process.exitCode = 1;
        return;
      }
      process.stdout.write(`artifact historical replay is current: ${args.output}\n`);
      return;
    }
    fs.mkdirSync(path.dirname(args.output), { recursive: true });
    fs.writeFileSync(args.output, serialized);
    process.stdout.write(`wrote ${args.output}\n`);
  } catch (error) {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 2;
  }
}

if (require.main === module) main();

module.exports = { OUTPUT_PATH, buildReport, confusion, rate, validateReport };
