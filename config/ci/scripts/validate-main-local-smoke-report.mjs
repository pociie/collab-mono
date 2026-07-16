#!/usr/bin/env node
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { parseOptions } from './local-service-common.mjs';

function add(findings, status, id, message, evidence = []) {
  findings.push({ status, id, message, evidence });
}

function render(findings) {
  const rank = { blocker: 3, warn: 2, pass: 1 };
  for (const finding of [...findings].sort((a, b) => rank[b.status] - rank[a.status])) {
    console.log(`${finding.status.toUpperCase().padEnd(7)} ${finding.id}: ${finding.message}`);
    for (const evidence of finding.evidence) {
      console.log(`        - ${evidence}`);
    }
  }
}

async function readJson(filePath) {
  return JSON.parse(await readFile(path.resolve(process.cwd(), filePath), 'utf8'));
}

function smokeStepName(command) {
  return `smoke:${command.join(' ')}`;
}

const options = parseOptions(process.argv.slice(2));
const outputJson = Boolean(options.json);
const strict = Boolean(options.strict);
const allowFailure = Boolean(options.allow_failure);
const reportPath =
  options.report_path || '.tmp/ci-local-smoke/reports/main-local-smoke.json';
const expectedTarget = options.target || 'macbook-local';
const expectedProfile = options.profile || 'web-only';
const findings = [];

let report = null;
if (!existsSync(reportPath)) {
  add(
    findings,
    'blocker',
    'smoke-report:file',
    `Smoke report does not exist: ${reportPath}`,
  );
} else {
  try {
    report = await readJson(reportPath);
    add(findings, 'pass', 'smoke-report:file', `Loaded smoke report: ${reportPath}`);
  } catch (error) {
    add(
      findings,
      'blocker',
      'smoke-report:json',
      `Smoke report is not valid JSON: ${reportPath}`,
      [error instanceof Error ? error.message : String(error)],
    );
  }
}

if (report) {
  add(
    findings,
    report.schemaVersion === 'collab-main-local-smoke-run/v1' ? 'pass' : 'blocker',
    'smoke-report:schema',
    report.schemaVersion === 'collab-main-local-smoke-run/v1'
      ? 'Smoke report schema version is supported.'
      : 'Smoke report schema version is missing or unsupported.',
    report.schemaVersion ? [`schemaVersion=${report.schemaVersion}`] : [],
  );

  add(
    findings,
    report.targetId === expectedTarget ? 'pass' : 'blocker',
    'smoke-report:target',
    report.targetId === expectedTarget
      ? `Smoke report target matches: ${expectedTarget}`
      : `Smoke report target does not match expected target ${expectedTarget}.`,
    [`actual=${report.targetId ?? '<missing>'}`],
  );

  add(
    findings,
    report.profile === expectedProfile ? 'pass' : 'blocker',
    'smoke-report:profile',
    report.profile === expectedProfile
      ? `Smoke report profile matches: ${expectedProfile}`
      : `Smoke report profile does not match expected profile ${expectedProfile}.`,
    [`actual=${report.profile ?? '<missing>'}`],
  );

  add(
    findings,
    report.ok === true || allowFailure ? 'pass' : 'blocker',
    'smoke-report:ok',
    report.ok === true
      ? 'Smoke report records a successful run.'
      : allowFailure
        ? 'Smoke report records a failed run, but failure is allowed for inspection.'
        : 'Smoke report records a failed run.',
    report.error ? [`error=${report.error}`] : [],
  );

  const steps = Array.isArray(report.steps) ? report.steps : [];
  const stepNames = steps.map(step => step.name);
  const requiredSteps = [
    'check-local-prerequisites',
    'validate-target',
    'build',
    'stop-previous-owned-services',
  ];
  const reportServices = Array.isArray(report.services) ? report.services : [];
  const invalidRequiredPortServices = reportServices.flatMap(service => {
    const requiredPorts = service?.requiredPorts;
    if (!Array.isArray(requiredPorts) || requiredPorts.length === 0) {
      return [`${service?.id ?? '<unknown>'}:missing-requiredPorts`];
    }
    if (!requiredPorts.every(port => Number.isInteger(port) && port > 0)) {
      return [`${service?.id ?? '<unknown>'}:invalid-requiredPorts`];
    }
    if (!requiredPorts.includes(service.port)) {
      return [`${service?.id ?? '<unknown>'}:missing-primary-port:${service.port}`];
    }
    return [];
  });
  add(
    findings,
    invalidRequiredPortServices.length === 0 ? 'pass' : 'blocker',
    'smoke-report:service-ports',
    invalidRequiredPortServices.length === 0
      ? 'Smoke report records required port contracts for all services.'
      : 'Smoke report has invalid or incomplete service port contracts.',
    invalidRequiredPortServices,
  );

  if (reportServices.length > 0) {
    requiredSteps.push('start-local-services');
    for (const service of reportServices) {
      if (service?.id) {
        const protocol = service.healthProtocol === 'grpc' ? 'grpc' : 'http';
        requiredSteps.push(`wait-on-${protocol}:${service.id}`);
      }
    }
  }
  const reportSmokeCommands = Array.isArray(report.smokeCommands) ? report.smokeCommands : [];
  for (const command of reportSmokeCommands) {
    if (Array.isArray(command) && command.length > 0) {
      requiredSteps.push(smokeStepName(command));
    }
  }
  const missingSteps = requiredSteps.filter(step => !stepNames.includes(step));
  const failedSteps = steps.filter(step => step.status !== 0);
  add(
    findings,
    missingSteps.length === 0 && failedSteps.length === 0 ? 'pass' : 'blocker',
    'smoke-report:steps',
    missingSteps.length === 0 && failedSteps.length === 0
      ? 'Smoke report contains the required successful execution steps.'
      : 'Smoke report is missing required steps or contains failed steps.',
    [
      ...missingSteps.map(step => `missing=${step}`),
      ...failedSteps.map(step => `failed=${step.name}:${step.status}`),
    ],
  );

  const cleanupSteps = Array.isArray(report.cleanupSteps) ? report.cleanupSteps : [];
  const failedCleanup = cleanupSteps.filter(step => step.status !== 0);
  add(
    findings,
    cleanupSteps.length > 0 && failedCleanup.length === 0 ? 'pass' : 'blocker',
    'smoke-report:cleanup',
    cleanupSteps.length > 0 && failedCleanup.length === 0
      ? 'Smoke report records successful cleanup.'
      : 'Smoke report cleanup evidence is missing or failed.',
    failedCleanup.map(step => `failed=${step.name}:${step.status}`),
  );

  const serviceLogEvidence = (report.services ?? [])
    .map(service => service.logPath)
    .filter(Boolean);
  const missingLogs = serviceLogEvidence.filter(logPath => !existsSync(logPath));
  add(
    findings,
    serviceLogEvidence.length === 0 || missingLogs.length === 0 ? 'pass' : 'warn',
    'smoke-report:logs',
    serviceLogEvidence.length === 0
      ? 'Smoke report has no service log paths for this profile.'
      : missingLogs.length === 0
        ? 'Smoke report service log paths exist.'
        : 'Some smoke report service log paths do not exist.',
    missingLogs,
  );
}

const summary = {
  schemaVersion: 'collab-main-local-smoke-report-validation/v1',
  ok: !findings.some(finding => finding.status === 'blocker'),
  blockers: findings.filter(finding => finding.status === 'blocker').length,
  warnings: findings.filter(finding => finding.status === 'warn').length,
  passes: findings.filter(finding => finding.status === 'pass').length,
  reportPath,
  expectedTarget,
  expectedProfile,
  findings,
};

if (outputJson) {
  console.log(JSON.stringify(summary, null, 2));
} else {
  render(findings);
}

if (strict && !summary.ok) {
  process.exit(1);
}
