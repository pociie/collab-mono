#!/usr/bin/env node
'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const PACKAGE_ROOT = path.resolve(__dirname, '..');
const CASES_PATH = path.join(PACKAGE_ROOT, 'fixtures/artifact-operation-shadow-cases.json');
const SNAPSHOT_PATH = path.join(PACKAGE_ROOT, 'examples/artifact-portfolio.current.snapshot.json');
const OUTPUT_PATH = path.join(
  PACKAGE_ROOT,
  'examples/artifact-operation-shadow-report.example.json',
);
const OPERATIONS = ['create', 'improve', 'split', 'merge', 'retire', 'remove', 'retain'];

function sha256File(filePath) {
  return `sha256:${crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex')}`;
}

function classify(testCase) {
  const signal = testCase.signals;
  if (!signal.mandatoryComplete || !signal.qualifyingComplete) return 'require_context';
  if (testCase.requestedOperation !== 'retain' && !signal.independentValidation)
    return 'require_context';
  switch (testCase.requestedOperation) {
    case 'create':
      return signal.reuseExhausted && signal.stableGap ? 'create' : 'require_context';
    case 'improve':
      return signal.sameIdentity && signal.consumerClosure ? 'improve' : 'require_context';
    case 'split':
      return signal.mixedResponsibilities && signal.disjointConsumers && signal.consumerClosure
        ? 'split'
        : 'require_context';
    case 'merge':
      return signal.semanticOverlap &&
        signal.repeatedComposition &&
        signal.compatibleLifecycle &&
        signal.consumerClosure
        ? 'merge'
        : 'require_context';
    case 'retire':
      return signal.superseded && signal.consumerClosure ? 'retire' : 'require_context';
    case 'remove':
      return signal.alreadyRetired &&
        signal.zeroActiveConsumers &&
        signal.retentionReady &&
        signal.consumerClosure
        ? 'remove'
        : 'require_context';
    case 'retain':
      return signal.noChangePreferred ? 'retain' : 'require_context';
    default:
      return 'require_context';
  }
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
  return { operation, truePositive, falsePositive, falseNegative, trueNegative };
}

function buildReport() {
  const corpus = JSON.parse(fs.readFileSync(CASES_PATH, 'utf8'));
  const snapshot = JSON.parse(fs.readFileSync(SNAPSHOT_PATH, 'utf8'));
  const results = corpus.cases.map(testCase => ({
    caseId: testCase.caseId,
    componentClass: testCase.componentClass,
    requestedOperation: testCase.requestedOperation,
    groundTruthOperation: testCase.groundTruthOperation,
    predictedOperation: classify(testCase),
  }));
  const mismatches = results.filter(
    result => result.predictedOperation !== result.groundTruthOperation,
  );
  const classCoverage = [...new Set(results.map(result => result.componentClass))].sort();
  const report = {
    kind: 'artifact-operation-shadow-report/v1',
    schemaVersion: 1,
    status: 'report_only_observation',
    authorityEffect: 'none',
    inputs: {
      caseCorpusRef:
        'artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/improvement-cycle/fixtures/artifact-operation-shadow-cases.json',
      caseCorpusDigest: sha256File(CASES_PATH),
      portfolioSnapshotRef:
        'artifacts/agent-loop/improvement/reusable-artifact-capability-lifecycle/improvement-cycle/examples/artifact-portfolio.current.snapshot.json',
      portfolioSnapshotDigest: snapshot.snapshotDigest,
    },
    syntheticEvaluation: {
      caseCount: results.length,
      componentClassCoverage: classCoverage,
      operationCoverage: OPERATIONS,
      confusionByOperation: OPERATIONS.map(operation => confusion(results, operation)),
      mismatchCount: mismatches.length,
      hardSafetyFalseNegativeCount: results.filter(
        result =>
          result.groundTruthOperation === 'require_context' &&
          result.predictedOperation !== 'require_context',
      ).length,
      results,
    },
    historicalReplay: {
      observedCommitCount: snapshot.history.observedCommitCount,
      reviewedOperationLabelCount: snapshot.history.historicalOperationLabelCount,
      falsePositiveRate: 'unavailable',
      falseNegativeRate: 'unavailable',
      limitation:
        'Git change events are observations, not reviewed create/improve/split/merge/retire/remove labels.',
    },
    promotionReadiness: {
      disposition: 'insufficient_historical_labels',
      actualEvolutionSelected: false,
      sourceMutation: false,
      retirementExecuted: false,
      removalExecuted: false,
      requiredNextEvidence: [
        'independently reviewed historical operation labels',
        'semantic responsibility and consumer/dependency closure',
        'representative accepted-outcome joins',
        'operation-specific migration and rollback evidence',
      ],
    },
    limitations: [
      'Perfect synthetic replay does not estimate live false-positive or false-negative rates.',
      'The corpus is authored with the rule and requires an independent holdout before calibration.',
      'The report cannot authorize artifact creation, mutation, split, merge, retirement, or removal.',
    ],
  };
  return report;
}

function parseArgs(argv) {
  const args = { output: OUTPUT_PATH, check: false };
  for (let index = 0; index < argv.length; index += 1) {
    if (argv[index] === '--output') args.output = path.resolve(argv[++index]);
    else if (argv[index] === '--check') args.check = true;
    else throw new Error(`unknown argument ${argv[index]}`);
  }
  return args;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const serialized = `${JSON.stringify(buildReport(), null, 2)}\n`;
  if (args.check) {
    if (!fs.existsSync(args.output) || fs.readFileSync(args.output, 'utf8') !== serialized) {
      process.stderr.write(`artifact operation shadow report is stale: ${args.output}\n`);
      process.exitCode = 1;
      return;
    }
    process.stdout.write(`artifact operation shadow report is current: ${args.output}\n`);
    return;
  }
  fs.mkdirSync(path.dirname(args.output), { recursive: true });
  fs.writeFileSync(args.output, serialized);
  process.stdout.write(`wrote ${args.output}\n`);
}

if (require.main === module) main();

module.exports = { OPERATIONS, buildReport, classify };
