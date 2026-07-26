#!/usr/bin/env node

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';

const projectRoot = resolve('.');
const dependencyCruiserReportPath = '.tmp/governance/dependency-cruiser/report.json';
const outputPath = resolve(projectRoot, '.tmp/governance/dependency-cruiser/layer-parity-report.json');

const nodeChecks = [
  {
    id: 'component-layer-dependency',
    command: ['node', ['governance/hexagonal-architecture/component-layer-dependency-fitness.mjs', '--strict']],
    covers: [
      'domain/application/adapters/composition relative import direction',
      'domain framework/runtime package imports',
      'application runtime infrastructure package imports',
      'cross-package internal outer-layer imports as warnings',
    ],
  },
  {
    id: 'composition-boundary',
    command: ['node', ['governance/hexagonal-architecture/composition-boundary-fitness.mjs', '--strict']],
    covers: [
      'application layer imports of composition package surfaces',
      'apps/web/react application composition-surface imports',
    ],
  },
];

const dependencyCruiserLayerRules = new Set([
  'domain-must-not-depend-on-adapters',
  'domain-must-not-depend-on-composition',
]);
const dependencyCruiserWarningCandidateRules = new Set([
  'application-must-not-depend-on-adapter-implementation',
]);

const nodeResults = nodeChecks.map(runNodeCheck);
const dependencyCruiserReport = readJsonIfPresent(dependencyCruiserReportPath);
const layerFamilies = (dependencyCruiserReport?.ruleFamilies ?? []).filter(
  family =>
    dependencyCruiserLayerRules.has(family.rule) ||
    family.constraintFamily === 'domain-layer-direction',
);
const warningCandidateFamilies = (dependencyCruiserReport?.ruleFamilies ?? []).filter(
  family =>
    dependencyCruiserWarningCandidateRules.has(family.rule) ||
    family.constraintFamily === 'application-adapter-access',
);

const dependencyCruiserLayerViolationCount = layerFamilies.reduce(
  (sum, family) => sum + (family.violationCount ?? 0),
  0,
);
const dependencyCruiserLayerNewViolationCount = layerFamilies.reduce(
  (sum, family) => sum + (family.newViolationCount ?? 0),
  0,
);
const nodeOk = nodeResults.every(result => result.ok);
const dependencyCruiserOk =
  Boolean(dependencyCruiserReport) &&
  dependencyCruiserLayerViolationCount === 0 &&
  dependencyCruiserLayerNewViolationCount === 0;

const report = {
  ok: nodeOk && dependencyCruiserOk,
  status: nodeOk && dependencyCruiserOk ? 'parity-clean' : 'parity-drift',
  replacementDecision: 'dual-run',
  replacementRationale:
    'dependency-cruiser is the preferred source for direct source import direction, but Node fitness still covers framework/runtime imports and composition-surface semantics.',
  strictPromotionCandidate: nodeOk && dependencyCruiserOk,
  nodeChecks: nodeResults,
  dependencyCruiser: {
    reportPath: dependencyCruiserReportPath,
    reportPresent: Boolean(dependencyCruiserReport),
    layerRules: [...dependencyCruiserLayerRules],
    layerFamilies,
    warningCandidateRules: [...dependencyCruiserWarningCandidateRules],
    warningCandidateFamilies,
    layerViolationCount: dependencyCruiserLayerViolationCount,
    layerNewViolationCount: dependencyCruiserLayerNewViolationCount,
  },
  coverageComparison: [
    {
      constraint: 'relative source import direction',
      sourceOfTruth: 'dependency-cruiser',
      nodeCoverage: 'covered',
      dependencyCruiserCoverage: 'covered',
      decision: 'dependency-cruiser-primary',
    },
    {
      constraint: 'domain/application runtime infrastructure imports',
      sourceOfTruth: 'node',
      nodeCoverage: 'covered',
      dependencyCruiserCoverage: 'not-covered',
      decision: 'keep-node',
    },
    {
      constraint: 'application composition package surface imports',
      sourceOfTruth: 'node',
      nodeCoverage: 'covered',
      dependencyCruiserCoverage: 'partially-covered',
      decision: 'dual-run',
    },
    {
      constraint: 'adapter implementation import from application',
      sourceOfTruth: 'dependency-cruiser-warning-candidate',
      nodeCoverage: 'covered-for-relative-imports',
      dependencyCruiserCoverage: 'covered',
      decision: 'warning-before-strict',
    },
  ],
  checkedAt: new Date().toISOString(),
};

mkdirSync(dirname(outputPath), { recursive: true });
writeFileSync(outputPath, `${JSON.stringify(report, null, 2)}\n`);
console.log(`[dependency-cruiser layer parity] ${report.status}`);

if (!report.ok) {
  process.exitCode = 1;
}

function runNodeCheck(check) {
  const [command, args] = check.command;
  const result = spawnSync(command, args, {
    cwd: projectRoot,
    encoding: 'utf8',
    maxBuffer: 1024 * 1024 * 8,
  });
  return {
    id: check.id,
    ok: result.status === 0,
    status: result.status,
    command: [command, ...args].join(' '),
    covers: check.covers,
    stdout: result.stdout.trim(),
    stderr: result.stderr.trim(),
  };
}

function readJsonIfPresent(path) {
  const absolutePath = resolve(projectRoot, path);
  return existsSync(absolutePath) ? JSON.parse(readFileSync(absolutePath, 'utf8')) : null;
}
