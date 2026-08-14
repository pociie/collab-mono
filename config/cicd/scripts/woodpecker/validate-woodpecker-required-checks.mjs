#!/usr/bin/env node
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { cicdManifests } from '../../script-paths.mjs';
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

function stepBlock(text, stepName) {
  const escapedStepName = stepName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(
    `(^|\\n)\\s*- name: ${escapedStepName}\\n([\\s\\S]*?)(?=\\n\\s*- name: |\\n\\S|$)`,
  );
  return text.match(pattern)?.[0] ?? '';
}

function validateEntryShape(entry, group, index) {
  const errors = [];
  const prefix = `${group}[${index}]`;
  for (const key of ['id', 'workflow', 'step']) {
    if (!entry || typeof entry[key] !== 'string' || entry[key].trim() === '') {
      errors.push(`${prefix}.${key} must be a non-empty string`);
    }
  }
  if (
    !Array.isArray(entry?.matchPatterns) ||
    entry.matchPatterns.length === 0 ||
    entry.matchPatterns.some(pattern => typeof pattern !== 'string' || pattern.trim() === '')
  ) {
    errors.push(`${prefix}.matchPatterns must contain one or more non-empty strings`);
  }
  return errors;
}

async function readJson(filePath) {
  return JSON.parse(await readFile(path.resolve(process.cwd(), filePath), 'utf8'));
}

const options = parseOptions(process.argv.slice(2));
const outputJson = Boolean(options.json);
const strict = Boolean(options.strict);
const manifestPath = options.manifest || cicdManifests.woodpeckerRequiredChecks;
const findings = [];

let manifest = null;
try {
  manifest = await readJson(manifestPath);
  add(findings, 'pass', 'woodpecker-checks:manifest', `Loaded ${manifestPath}.`);
} catch (error) {
  add(
    findings,
    'blocker',
    'woodpecker-checks:manifest',
    `Unable to read required checks manifest: ${manifestPath}`,
    [error instanceof Error ? error.message : String(error)],
  );
}

if (manifest) {
  add(
    findings,
    manifest.schemaVersion === 'collab-woodpecker-required-checks/v1' ? 'pass' : 'blocker',
    'woodpecker-checks:schema-version',
    manifest.schemaVersion === 'collab-woodpecker-required-checks/v1'
      ? 'Manifest schema version is supported.'
      : 'Manifest schema version is missing or unsupported.',
    manifest.schemaVersion ? [`schemaVersion=${manifest.schemaVersion}`] : [],
  );

  add(
    findings,
    typeof manifest.branch === 'string' && manifest.branch.trim() ? 'pass' : 'blocker',
    'woodpecker-checks:branch',
    typeof manifest.branch === 'string' && manifest.branch.trim()
      ? `Manifest branch is ${manifest.branch}.`
      : 'Manifest branch must be a non-empty string.',
  );

  const groups = [
    ['pullRequestMerge', manifest.pullRequestMerge],
    ['mainPushSmoke', manifest.mainPushSmoke],
  ];
  const allEntries = [];

  for (const [group, entries] of groups) {
    if (!Array.isArray(entries)) {
      add(findings, 'blocker', `woodpecker-checks:${group}`, `${group} must be an array.`);
      continue;
    }
    if (group === 'pullRequestMerge' && entries.length === 0) {
      add(
        findings,
        'blocker',
        'woodpecker-checks:pull-request-merge',
        'pullRequestMerge must declare at least one required check.',
      );
    }
    entries.forEach((entry, index) => {
      const shapeErrors = validateEntryShape(entry, group, index);
      if (shapeErrors.length > 0) {
        add(
          findings,
          'blocker',
          `woodpecker-checks:${group}:shape:${index}`,
          'Required check entry has an invalid shape.',
          shapeErrors,
        );
      } else {
        allEntries.push({ ...entry, group });
      }
    });
  }

  const duplicateIds = allEntries
    .map(entry => entry.id)
    .filter((id, index, ids) => ids.indexOf(id) !== index);
  add(
    findings,
    duplicateIds.length === 0 ? 'pass' : 'blocker',
    'woodpecker-checks:unique-ids',
    duplicateIds.length === 0
      ? 'Required check ids are unique.'
      : 'Required check ids must be unique.',
    [...new Set(duplicateIds)],
  );

  const expectedPrSteps = [
    'branch-policy',
    'loop-architecture',
    'quality',
    'fitness',
    'typecheck',
    'test',
    'coverage',
    'build',
    'governance-policy',
  ];
  const prSteps = new Set(
    allEntries.filter(entry => entry.group === 'pullRequestMerge').map(entry => entry.step),
  );
  const missingPrSteps = expectedPrSteps.filter(step => !prSteps.has(step));
  add(
    findings,
    missingPrSteps.length === 0 ? 'pass' : 'blocker',
    'woodpecker-checks:pull-request-steps',
    missingPrSteps.length === 0
      ? 'Pull request merge checks cover the expected Woodpecker CI steps.'
      : 'Pull request merge checks are missing expected Woodpecker CI steps.',
    missingPrSteps,
  );

  const smokeSteps = new Set(
    allEntries.filter(entry => entry.group === 'mainPushSmoke').map(entry => entry.step),
  );
  add(
    findings,
    smokeSteps.has('main-local-smoke') ? 'pass' : 'blocker',
    'woodpecker-checks:main-smoke-step',
    smokeSteps.has('main-local-smoke')
      ? 'Main push smoke checks include main-local-smoke.'
      : 'Main push smoke checks must include main-local-smoke.',
  );

  const workflowCache = new Map();
  for (const entry of allEntries) {
    const absoluteWorkflowPath = path.resolve(process.cwd(), entry.workflow);
    if (!existsSync(absoluteWorkflowPath)) {
      add(
        findings,
        'blocker',
        `woodpecker-checks:workflow:${entry.id}`,
        `Workflow file does not exist for ${entry.id}.`,
        [entry.workflow],
      );
      continue;
    }

    if (!workflowCache.has(entry.workflow)) {
      workflowCache.set(entry.workflow, await readFile(absoluteWorkflowPath, 'utf8'));
    }
    const workflowText = workflowCache.get(entry.workflow);
    add(
      findings,
      stepBlock(workflowText, entry.step) ? 'pass' : 'blocker',
      `woodpecker-checks:step:${entry.id}`,
      stepBlock(workflowText, entry.step)
        ? `${entry.id} maps to ${entry.workflow}#${entry.step}.`
        : `${entry.id} references a missing Woodpecker workflow step.`,
      [`workflow=${entry.workflow}`, `step=${entry.step}`],
    );
  }
}

const summary = {
  schemaVersion: 'collab-woodpecker-required-checks-validation/v1',
  ok: !findings.some(finding => finding.status === 'blocker'),
  blockers: findings.filter(finding => finding.status === 'blocker').length,
  warnings: findings.filter(finding => finding.status === 'warn').length,
  passes: findings.filter(finding => finding.status === 'pass').length,
  manifestPath,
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
