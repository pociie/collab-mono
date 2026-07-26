#!/usr/bin/env node
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { cicdGeneratedReports } from '../../cicd/script-paths.mjs';
import {
  isPidRunning,
  loadTarget,
  parseOptions,
  portOwners,
  readMetadata,
} from '../../cicd/scripts/local-smoke/local-service-common.mjs';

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
const reportPath = options.report_path || cicdGeneratedReports.mainLocalDeploy;
const expectedTarget = options.target || 'macbook-local';
const expectedProfile = options.profile || 'runtime-full';
const findings = [];

let report = null;
if (!existsSync(reportPath)) {
  add(findings, 'blocker', 'deploy-report:file', `Deploy report does not exist: ${reportPath}`);
} else {
  try {
    report = await readJson(reportPath);
    add(findings, 'pass', 'deploy-report:file', `Loaded deploy report: ${reportPath}`);
  } catch (error) {
    add(
      findings,
      'blocker',
      'deploy-report:json',
      `Deploy report is not valid JSON: ${reportPath}`,
      [error instanceof Error ? error.message : String(error)],
    );
  }
}

let target = null;
let metadata = null;
try {
  target = await loadTarget(expectedTarget);
  metadata = await readMetadata(target);
} catch (error) {
  add(
    findings,
    'blocker',
    'deploy-target:load',
    `Could not load deployment target ${expectedTarget}.`,
    [error instanceof Error ? error.message : String(error)],
  );
}

if (report) {
  add(
    findings,
    report.schemaVersion === 'collab-local-runtime-deploy/v1' ? 'pass' : 'blocker',
    'deploy-report:schema',
    report.schemaVersion === 'collab-local-runtime-deploy/v1'
      ? 'Deploy report schema version is supported.'
      : 'Deploy report schema version is missing or unsupported.',
    report.schemaVersion ? [`schemaVersion=${report.schemaVersion}`] : [],
  );

  add(
    findings,
    report.targetId === expectedTarget ? 'pass' : 'blocker',
    'deploy-report:target',
    report.targetId === expectedTarget
      ? `Deploy report target matches: ${expectedTarget}`
      : `Deploy report target does not match expected target ${expectedTarget}.`,
    [`actual=${report.targetId ?? '<missing>'}`],
  );

  add(
    findings,
    report.profile === expectedProfile ? 'pass' : 'blocker',
    'deploy-report:profile',
    report.profile === expectedProfile
      ? `Deploy report profile matches: ${expectedProfile}`
      : `Deploy report profile does not match expected profile ${expectedProfile}.`,
    [`actual=${report.profile ?? '<missing>'}`],
  );

  add(
    findings,
    report.ok === true ? 'pass' : 'blocker',
    'deploy-report:ok',
    report.ok === true
      ? 'Deploy report records a successful deployment.'
      : 'Deploy report records a failed deployment.',
    report.error ? [`error=${report.error}`] : [],
  );

  const steps = Array.isArray(report.steps) ? report.steps : [];
  const stepNames = steps.map(step => step.name);
  const reportServices = Array.isArray(report.services) ? report.services : [];
  const requiredSteps = [
    'check-local-prerequisites',
    'validate-target',
    'build',
    'stop-previous-owned-services',
    'start-local-services',
  ];

  for (const service of reportServices) {
    if (service?.id) {
      const protocol = service.healthProtocol === 'grpc' ? 'grpc' : 'http';
      requiredSteps.push(`wait-on-${protocol}:${service.id}`);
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
    'deploy-report:steps',
    missingSteps.length === 0 && failedSteps.length === 0
      ? 'Deploy report contains the required successful execution steps.'
      : 'Deploy report is missing required steps or contains failed steps.',
    [
      ...missingSteps.map(step => `missing=${step}`),
      ...failedSteps.map(step => `failed=${step.name}:${step.status}`),
    ],
  );

  const cleanupSteps = Array.isArray(report.cleanupSteps) ? report.cleanupSteps : [];
  add(
    findings,
    cleanupSteps.length === 0 ? 'pass' : 'blocker',
    'deploy-report:retention',
    cleanupSteps.length === 0
      ? 'Deploy report did not clean up services after successful deployment.'
      : 'Deploy report includes cleanup steps; successful deploy should retain services.',
    cleanupSteps.map(step => `${step.name}:${step.status}`),
  );
}

if (target && report) {
  const expectedServiceIds = new Set(target.profiles?.[expectedProfile] ?? []);
  const metadataServices = Array.isArray(metadata?.services) ? metadata.services : [];
  const metadataServiceIds = new Set(metadataServices.map(service => service.id));
  const missingMetadataServices = [...expectedServiceIds].filter(id => !metadataServiceIds.has(id));

  add(
    findings,
    metadata?.profile === expectedProfile && missingMetadataServices.length === 0
      ? 'pass'
      : 'blocker',
    'deploy-metadata:services',
    metadata?.profile === expectedProfile && missingMetadataServices.length === 0
      ? 'Deployment metadata records all retained services.'
      : 'Deployment metadata is missing, mismatched, or incomplete.',
    [
      `pidFile=${target.pidFile}`,
      `actualProfile=${metadata?.profile ?? '<missing>'}`,
      ...missingMetadataServices.map(id => `missing=${id}`),
    ],
  );

  const stoppedServices = metadataServices.filter(service => !isPidRunning(service.pid));
  add(
    findings,
    stoppedServices.length === 0 ? 'pass' : 'blocker',
    'deploy-runtime:pids',
    stoppedServices.length === 0
      ? 'All retained service PIDs are running.'
      : 'Some retained service PIDs are not running.',
    stoppedServices.map(service => `${service.id}:${service.pid}`),
  );

  const portProblems = metadataServices.flatMap(service => {
    const ports = Array.isArray(service.requiredPorts) ? service.requiredPorts : [service.port];
    return ports.flatMap(port => {
      const owners = portOwners(port);
      return owners.length > 0 ? [] : [`${service.id}:${port}:no-listener`];
    });
  });
  add(
    findings,
    portProblems.length === 0 ? 'pass' : 'blocker',
    'deploy-runtime:ports',
    portProblems.length === 0
      ? 'All retained service ports have listeners.'
      : 'Some retained service ports have no listener.',
    portProblems,
  );
}

const serviceLogEvidence = (report?.services ?? []).map(service => service.logPath).filter(Boolean);
const missingLogs = serviceLogEvidence.filter(logPath => !existsSync(logPath));
add(
  findings,
  serviceLogEvidence.length === 0 || missingLogs.length === 0 ? 'pass' : 'warn',
  'deploy-report:logs',
  serviceLogEvidence.length === 0
    ? 'Deploy report has no service log paths for this profile.'
    : missingLogs.length === 0
      ? 'Deploy report service log paths exist.'
      : 'Some deploy report service log paths do not exist.',
  missingLogs,
);

const summary = {
  schemaVersion: 'collab-local-runtime-deploy-report-validation/v1',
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
