#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { performance } = require('node:perf_hooks');
const {
  REPOSITORY_ROOT,
  CANDIDATE_PATH,
  PROPERTY_PATH,
  validateCandidate,
  sha,
  canonical,
} = require('./operation_order_lifecycle_model.cjs');

function parseArgs(argv) {
  const result = { input: CANDIDATE_PATH, json: false, pretty: false, measure: false };
  for (let index = 0; index < argv.length; index += 1) {
    if (argv[index] === '--input') result.input = argv[++index];
    else if (argv[index] === '--json') result.json = true;
    else if (argv[index] === '--pretty') result.pretty = true;
    else if (argv[index] === '--measure') result.measure = true;
    else throw new Error(`unknown argument: ${argv[index]}`);
  }
  return result;
}

function execute(options) {
  const startedCpu = process.cpuUsage();
  const started = performance.now();
  const candidatePath = path.resolve(REPOSITORY_ROOT, options.input);
  const candidate = JSON.parse(fs.readFileSync(candidatePath, 'utf8'));
  const propertyCatalog = JSON.parse(
    fs.readFileSync(path.join(REPOSITORY_ROOT, PROPERTY_PATH), 'utf8'),
  );
  const findings = validateCandidate(candidate, propertyCatalog);
  const elapsed = performance.now() - started;
  const cpu = process.cpuUsage(startedCpu);
  const report = {
    kind: 'operation-order-lifecycle-validation-report/v1',
    status: findings.length
      ? 'invalid'
      : candidate.findings.some(item => item.severity === 'blocking')
        ? 'valid_with_blocking_findings'
        : 'valid_non_blocking',
    authorityEffect: 'none',
    stateMutationPerformed: false,
    runtimeIntegrationAuthorized: false,
    candidateRef: candidate.candidateRef,
    candidateFingerprint: candidate.integrity.digest,
    validationFindings: findings,
    candidateFindings: candidate.findings,
    findingOrderDigest: sha(
      canonical({ validationFindings: findings, candidateFindings: candidate.findings }),
    ),
    limitations: [
      'Deterministic validation does not establish semantic acceptance, authority, phase transition, integration, settlement or runtime activation.',
      'Exact accepted predecessor deferments, missing context-map contracts and same-domain rule decisions remain distinct blocking findings and are not guessed by this report.',
    ],
  };
  if (options.measure) {
    report.observation = {
      condition: 'local_process_observation_not_gate',
      wallMilliseconds: Math.round(elapsed * 1000) / 1000,
      cpuUserMicroseconds: cpu.user,
      cpuSystemMicroseconds: cpu.system,
      maximumRssKiB: process.resourceUsage().maxRSS,
      findingOrderDigest: report.findingOrderDigest,
    };
  }
  return report;
}

if (require.main === module) {
  try {
    const options = parseArgs(process.argv.slice(2));
    const report = execute(options);
    if (options.json || options.pretty || options.measure)
      process.stdout.write(
        `${JSON.stringify(report, null, options.pretty || options.measure ? 2 : 0)}\n`,
      );
    else
      process.stdout.write(
        `${report.status}: ${report.validationFindings.length} validation finding(s), ${report.candidateFindings.length} candidate blocking finding(s)\n`,
      );
    process.exitCode = report.validationFindings.length ? 1 : 0;
  } catch (error) {
    process.stderr.write(`capability_or_input_failure: ${error.message}\n`);
    process.exitCode = 2;
  }
}

module.exports = { execute, parseArgs };
