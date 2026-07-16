#!/usr/bin/env node
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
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

function triggerEvidence(workflowText) {
  const evidence = [];
  if (/(^|\n)\s+push\s*:/.test(workflowText)) evidence.push('push');
  if (/(^|\n)\s+pull_request\s*:/.test(workflowText)) evidence.push('pull_request');
  if (/(^|\n)\s+workflow_dispatch\s*:/.test(workflowText)) evidence.push('workflow_dispatch');
  return evidence;
}

const options = parseOptions(process.argv.slice(2));
const outputJson = Boolean(options.json);
const strict = Boolean(options.strict);
const requireManualOnly = Boolean(options.require_manual_only);
const requireAbsent = Boolean(options.require_absent);
const workflowPath = options.workflow || '.github/workflows/ci.yml';
const findings = [];

if (!existsSync(workflowPath)) {
  add(
    findings,
    'pass',
    'github-actions:workflow',
    `GitHub Actions workflow is absent: ${workflowPath}`,
  );
} else {
  const workflowText = await readFile(workflowPath, 'utf8');
  const triggers = triggerEvidence(workflowText);
  const automaticTriggers = triggers.filter(trigger => trigger !== 'workflow_dispatch');

  add(
    findings,
    requireAbsent ? 'blocker' : 'pass',
    'github-actions:workflow',
    requireAbsent
      ? `GitHub Actions workflow must be removed, but it still exists: ${workflowPath}`
      : `GitHub Actions workflow exists: ${workflowPath}`,
  );

  if (!requireAbsent) {
    add(
      findings,
      triggers.includes('workflow_dispatch') ? 'pass' : requireManualOnly ? 'blocker' : 'warn',
      'github-actions:manual-dispatch',
      triggers.includes('workflow_dispatch')
        ? 'GitHub Actions workflow has a manual diagnostic trigger.'
        : 'GitHub Actions workflow does not expose workflow_dispatch for manual diagnostics.',
    );
  }

  add(
    findings,
    automaticTriggers.length === 0
      ? 'pass'
      : requireAbsent || requireManualOnly
        ? 'blocker'
        : 'warn',
    'github-actions:automatic-triggers',
    automaticTriggers.length === 0
      ? 'GitHub Actions workflow has no automatic push/pull_request triggers.'
      : requireAbsent
        ? 'GitHub Actions workflow still has automatic triggers; remove the workflow so GitHub Actions is not used.'
        : 'GitHub Actions workflow still has automatic triggers; remove the workflow before the Woodpecker-only cutover.',
    automaticTriggers,
  );

  if (!requireAbsent) {
    add(
      findings,
      workflowText.includes('TURBO_TOKEN') && workflowText.includes('TURBO_TEAM') ? 'pass' : 'warn',
      'github-actions:turbo-cache-env',
      workflowText.includes('TURBO_TOKEN') && workflowText.includes('TURBO_TEAM')
        ? 'GitHub Actions migration workflow still exposes Turborepo Remote Cache env while it remains active.'
        : 'GitHub Actions migration workflow does not expose Turborepo Remote Cache env.',
    );
  }
}

const summary = {
  schemaVersion: 'collab-github-actions-migration-audit/v1',
  ok: !findings.some(finding => finding.status === 'blocker'),
  blockers: findings.filter(finding => finding.status === 'blocker').length,
  warnings: findings.filter(finding => finding.status === 'warn').length,
  passes: findings.filter(finding => finding.status === 'pass').length,
  workflowPath,
  requireManualOnly,
  requireAbsent,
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
