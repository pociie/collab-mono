#!/usr/bin/env node
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { evaluateCoverageThresholdConfiguration } from '../../pipeline/coverage-threshold-policy.mjs';
import { ciPipeline, taskById } from '../../pipeline/definition.mjs';
import { verificationAction, verificationCommand } from '../core/verification-operation.mjs';
import { parseOptions } from '../local-smoke/local-service-common.mjs';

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
  return JSON.parse(await readFile(filePath, 'utf8'));
}

async function readTextIfExists(filePath) {
  return existsSync(filePath) ? readFile(filePath, 'utf8') : '';
}

function hasCoverageCommand(pkg) {
  return Boolean(pkg.scripts?.coverage);
}

function workspacePackagePaths(rootPackage) {
  return (rootPackage.workspaces ?? [])
    .filter(workspacePath => !workspacePath.includes('*'))
    .map(workspacePath => path.resolve(process.cwd(), workspacePath, 'package.json'))
    .filter(packagePath => existsSync(packagePath));
}

const options = parseOptions(process.argv.slice(2));
const outputJson = Boolean(options.json);
const strict = Boolean(options.strict);
const requireCoverageGate = Boolean(options.require_coverage_gate);
const findings = [];
const rootPackage = await readJson('package.json');
const turboJson = existsSync('turbo.json') ? await readJson('turbo.json') : null;

const packagePaths = workspacePackagePaths(rootPackage);
const vitestPackages = [];

for (const packagePath of packagePaths) {
  const pkg = await readJson(packagePath);
  if (!/\bvitest\b/.test(JSON.stringify(pkg.scripts ?? {}))) continue;
  const packageDir = path.dirname(packagePath);
  const configCandidates = [
    'vitest.config.ts',
    'vitest.config.mts',
    'vitest.config.js',
    'vitest.config.mjs',
    'vite.config.ts',
    'vite.config.mts',
    'vite.config.js',
    'vite.config.mjs',
  ].map(fileName => path.join(packageDir, fileName));
  const configTexts = await Promise.all(configCandidates.map(readTextIfExists));
  vitestPackages.push({
    name: pkg.name ?? path.relative(process.cwd(), packageDir),
    packageDir: path.relative(process.cwd(), packageDir),
    hasCoverageCommand: hasCoverageCommand(pkg),
    hasThreshold: configTexts.some(text => evaluateCoverageThresholdConfiguration(text).satisfied),
  });
}

add(
  findings,
  vitestPackages.length > 0 ? 'pass' : 'warn',
  'coverage:vitest-packages',
  vitestPackages.length > 0
    ? `Detected ${vitestPackages.length} Vitest-backed package(s).`
    : 'No Vitest-backed packages were detected for coverage readiness.',
  vitestPackages.map(pkg => `${pkg.name} (${pkg.packageDir})`),
);

const missingCoverageScripts = vitestPackages.filter(pkg => !pkg.hasCoverageCommand);
const missingThresholds = vitestPackages.filter(pkg => !pkg.hasThreshold);
const missingTurboCoverageTask = !turboJson?.tasks?.coverage;
const expectedWoodpeckerCoverageCommand = 'node config/cicd/scripts/pipeline/run-task.mjs coverage';
const coverageTask = taskById('coverage');
const coverageAction = verificationAction('coverage');
const coverageWorkspaceStep = coverageAction.steps.find(step => step.kind === 'workspace-tasks');
const coverageReadinessStep = coverageAction.steps.find(step => step.kind === 'process');
const expectedCoverageTaskCommand = verificationCommand('coverage').join(' ');
const woodpeckerPipelineText = await readTextIfExists(ciPipeline.workflowPath);
const missingWoodpeckerCoverageEvidence =
  !existsSync(ciPipeline.workflowPath) ||
  !woodpeckerPipelineText.includes(expectedWoodpeckerCoverageCommand) ||
  coverageTask?.command.join(' ') !== expectedCoverageTaskCommand ||
  !coverageReadinessStep?.command.some(argument =>
    argument.endsWith('/audit-test-coverage-readiness.mjs'),
  ) ||
  !coverageWorkspaceStep?.tasks.includes('coverage') ||
  coverageWorkspaceStep.scope !== 'coverage-packages';
const statusWhenRequired = requireCoverageGate ? 'blocker' : 'warn';

add(
  findings,
  missingCoverageScripts.length === 0 ? 'pass' : statusWhenRequired,
  'coverage:package-scripts',
  missingCoverageScripts.length === 0
    ? 'Every Vitest-backed package exposes the Turbo-addressable `coverage` command.'
    : 'Some Vitest-backed packages do not expose a `coverage` script, so `turbo run coverage` cannot execute them.',
  missingCoverageScripts.map(pkg => `${pkg.name} (${pkg.packageDir})`),
);

add(
  findings,
  missingThresholds.length === 0 ? 'pass' : statusWhenRequired,
  'coverage:thresholds',
  missingThresholds.length === 0
    ? 'Every Vitest-backed package has a visible coverage threshold configuration.'
    : 'Some Vitest-backed packages do not expose visible coverage thresholds.',
  missingThresholds.map(pkg => `${pkg.name} (${pkg.packageDir})`),
);

add(
  findings,
  missingTurboCoverageTask ? statusWhenRequired : 'pass',
  'coverage:turbo-task',
  missingTurboCoverageTask
    ? 'turbo.json does not define a separate coverage task yet.'
    : 'turbo.json defines a separate coverage task.',
);

add(
  findings,
  missingWoodpeckerCoverageEvidence ? statusWhenRequired : 'pass',
  'coverage:woodpecker-status',
  missingWoodpeckerCoverageEvidence
    ? 'Woodpecker CI does not connect the coverage lane to both readiness and executable Turbo coverage.'
    : 'Woodpecker CI coverage executes readiness checks and the threshold-bearing Turbo coverage task.',
  [expectedWoodpeckerCoverageCommand, expectedCoverageTaskCommand],
);

const summary = {
  schemaVersion: 'collab-test-coverage-readiness/v1',
  ok: !findings.some(finding => finding.status === 'blocker'),
  blockers: findings.filter(finding => finding.status === 'blocker').length,
  warnings: findings.filter(finding => finding.status === 'warn').length,
  passes: findings.filter(finding => finding.status === 'pass').length,
  requireCoverageGate,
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
