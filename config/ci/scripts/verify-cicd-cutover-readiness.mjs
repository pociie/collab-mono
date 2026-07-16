#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { parseOptions } from './local-service-common.mjs';

function runJsonStep(id, command, args, env = process.env) {
  const result = spawnSync(command, args, {
    encoding: 'utf8',
    env,
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  let summary = null;
  try {
    summary = JSON.parse(result.stdout);
  } catch {
    summary = {
      schemaVersion: 'collab-cutover-step-error/v1',
      ok: false,
      blockers: 1,
      warnings: 0,
      passes: 0,
      findings: [
        {
          status: 'blocker',
          id: `${id}:json`,
          message: 'Step did not emit valid JSON.',
          evidence: [result.stderr.trim() || result.stdout.trim() || `exit code ${result.status}`],
        },
      ],
    };
  }

  return {
    id,
    command: [command, ...args].join(' '),
    exitCode: result.status,
    ok: Boolean(summary.ok) && result.status === 0,
    summary,
  };
}

function nextActionsForStep(step) {
  const findings = step.summary?.findings ?? [];
  return findings
    .filter(
      finding =>
        finding.status === 'blocker' ||
        (step.id === 'coverage-readiness' && finding.status === 'warn') ||
        (step.id === 'github-actions-migration' && finding.status === 'warn'),
    )
    .map(finding => {
      const evidenceText = (finding.evidence ?? []).join('\n');
      if (finding.id === 'woodpecker:token') {
        return 'Create/copy a Woodpecker user token and run `WOODPECKER_TOKEN=<token> npm run ci:woodpecker:verify-repo:strict`.';
      }
      if (
        finding.id === 'woodpecker:token-invalid' ||
        (finding.id === 'woodpecker:repo-show' && evidenceText.includes('client error 401'))
      ) {
        return 'Refresh the Woodpecker user token, set `WOODPECKER_TOKEN` in `config/ci/woodpecker/woodpecker.env`, run `npm run ci:woodpecker:verify-repo:strict`, then run `npm run ci:woodpecker:sync-turbo-secrets`.';
      }
      if (finding.id === 'github:token') {
        return 'Provide GitHub API access with `GITHUB_TOKEN`, `GH_TOKEN`, GitHub CLI auth, or the git credential helper, then run `npm run ci:github:verify-woodpecker-status:strict`.';
      }
      if (finding.id === 'turbo:woodpecker-remote-cache-secrets') {
        if (evidenceText.includes('client error 401')) {
          return 'Refresh the Woodpecker user token, set `WOODPECKER_TOKEN` in `config/ci/woodpecker/woodpecker.env`, run `npm run ci:woodpecker:verify-repo:strict`, then run `npm run ci:woodpecker:sync-turbo-secrets`.';
        }
        return 'Set `TURBO_TOKEN` and `TURBO_TEAM` in `config/ci/woodpecker/woodpecker.env`, run `npm run ci:woodpecker:sync-turbo-secrets`, then rerun `npm run ci:audit-turborepo`.';
      }
      if (finding.id?.startsWith('coverage:')) {
        return 'Standardize Vitest coverage scripts and 80% thresholds, then run `npm run ci:audit-coverage:strict` before making coverage a required status.';
      }
      if (finding.id === 'github-actions:automatic-triggers') {
        return 'Remove the GitHub Actions workflow and run `npm run ci:audit-github-actions-migration:absent`; CI/CD execution should be owned by Woodpecker.';
      }
      if (finding.id === 'woodpecker:repo-active') {
        return 'Activate `pociie/collab-mono` in the Woodpecker UI, then rerun repository verification.';
      }
      if (finding.id === 'github:woodpecker-status-visible') {
        return 'Trigger a Woodpecker pipeline from GitHub and wait until its commit status appears on the commit.';
      }
      if (finding.id === 'github:required-checks-manifest') {
        return 'Fix `config/ci/woodpecker/required-checks.json`, then run `npm run ci:validate-woodpecker-checks`.';
      }
      if (finding.id === 'github:woodpecker-workflows-in-ref') {
        return 'Commit and push the Woodpecker workflow files and required-check manifest, then trigger a Woodpecker pipeline for that commit.';
      }
      if (finding.id === 'github:woodpecker-required-checks-visible') {
        return 'Trigger a Woodpecker pipeline from GitHub and confirm every expected check in `config/ci/woodpecker/required-checks.json` appears on the commit.';
      }
      if (finding.id === 'github:branch-protection-woodpecker') {
        return 'Update GitHub branch protection or rulesets for `main` so required checks match `config/ci/woodpecker/required-checks.json`; GitHub Actions should remain absent.';
      }
      if (finding.id === 'vercel:manifest-boundary') {
        return 'Fix `config/vercel/env.manifest.json` or the env ownership boundary, then run `npm run vercel:env:validate`.';
      }
      if (finding.id === 'vercel:cli') {
        return 'Install and authenticate Vercel CLI, link the project with `vercel link`, then run `npm run vercel:env:audit`.';
      }
      if (finding.id?.startsWith('vercel:') && finding.id.endsWith(':keys')) {
        return 'Register the missing Vercel environment variables for the reported target, then rerun `npm run vercel:env:audit`.';
      }
      return finding.message;
    });
}

function classifyFinding(stepId, finding) {
  if (finding.status !== 'blocker') return null;

  const id = finding.id ?? '';
  const evidenceText = (finding.evidence ?? []).join('\n');

  if (
    id.includes(':token') ||
    id.includes(':token-invalid') ||
    id.includes(':secret') ||
    id === 'turbo:woodpecker-remote-cache-secrets' ||
    evidenceText.includes('client error 401')
  ) {
    return 'operator-secret';
  }

  if (
    id === 'woodpecker:repo-active' ||
    id === 'github:woodpecker-status-visible' ||
    id === 'github:woodpecker-required-checks-visible' ||
    id === 'github:branch-protection-woodpecker' ||
    id.startsWith('vercel:')
  ) {
    return 'external-provider';
  }

  if (
    id === 'vercel:manifest-boundary' ||
    id === 'github:required-checks-manifest' ||
    id === 'github:woodpecker-workflows-in-ref' ||
    id.startsWith('coverage:') ||
    stepId === 'local-readiness'
  ) {
    return 'repository';
  }

  return 'unknown';
}

function blockerBreakdownForSteps(steps) {
  const breakdown = {
    repository: 0,
    'operator-secret': 0,
    'external-provider': 0,
    unknown: 0,
  };

  for (const step of steps) {
    for (const finding of step.summary?.findings ?? []) {
      const scope = classifyFinding(step.id, finding);
      if (scope) breakdown[scope] += 1;
    }
  }

  return breakdown;
}

function render(summary) {
  console.log(
    `[verify-cicd-cutover-readiness] ok=${summary.ok} passes=${summary.passes} warnings=${summary.warnings} blockers=${summary.blockers}`,
  );
  console.log(
    `[verify-cicd-cutover-readiness] blocker-scope repository=${summary.blockerBreakdown.repository} operator-secret=${summary.blockerBreakdown['operator-secret']} external-provider=${summary.blockerBreakdown['external-provider']} unknown=${summary.blockerBreakdown.unknown}`,
  );
  for (const step of summary.steps) {
    const status = step.ok ? 'PASS' : 'BLOCKER';
    console.log(`${status.padEnd(7)} ${step.id}: blockers=${step.summary.blockers} warnings=${step.summary.warnings} passes=${step.summary.passes}`);
  }
  if (summary.nextActions.length > 0) {
    console.log('NEXT ACTIONS');
    for (const action of summary.nextActions) {
      console.log(`        - ${action}`);
    }
  }
}

const options = parseOptions(process.argv.slice(2));
const strict = Boolean(options.strict);
const outputJson = Boolean(options.json);
const reportPath = options.report_path;
const target = options.target || 'macbook-local';
const profile = options.profile || 'web-only';

const steps = [
  runJsonStep('local-readiness', 'node', [
    'config/ci/scripts/audit-main-local-smoke-readiness.mjs',
    '--json',
    '--target',
    target,
    '--profile',
    profile,
  ]),
  runJsonStep('turborepo-ci', 'node', [
    'config/ci/scripts/audit-turborepo-ci.mjs',
    '--require-remote-cache',
    '--json',
  ]),
  runJsonStep('coverage-readiness', 'node', [
    'config/ci/scripts/audit-test-coverage-readiness.mjs',
    '--json',
  ]),
  runJsonStep('github-actions-migration', 'node', [
    'config/ci/scripts/audit-github-actions-migration.mjs',
    '--require-absent',
    '--json',
  ]),
  runJsonStep('vercel-env', 'node', [
    'config/ci/scripts/audit-vercel-env.mjs',
    '--json',
  ]),
  runJsonStep('woodpecker-repository', 'node', [
    'config/ci/scripts/verify-woodpecker-repository.mjs',
    '--json',
  ]),
  runJsonStep('github-woodpecker-status', 'node', [
    'config/ci/scripts/verify-github-woodpecker-status.mjs',
    '--json',
  ]),
];

const summary = {
  schemaVersion: 'collab-cicd-cutover-readiness/v1',
  ok: steps.every(step => step.ok),
  blockers: steps.reduce((count, step) => count + (step.summary.blockers ?? 0), 0),
  warnings: steps.reduce((count, step) => count + (step.summary.warnings ?? 0), 0),
  passes: steps.reduce((count, step) => count + (step.summary.passes ?? 0), 0),
  blockerBreakdown: blockerBreakdownForSteps(steps),
  target,
  profile,
  steps,
  nextActions: [...new Set(steps.flatMap(nextActionsForStep))],
};

if (reportPath) {
  const absoluteReportPath = path.resolve(process.cwd(), reportPath);
  await mkdir(path.dirname(absoluteReportPath), { recursive: true });
  await writeFile(absoluteReportPath, `${JSON.stringify(summary, null, 2)}\n`);
}

if (outputJson) {
  console.log(JSON.stringify(summary, null, 2));
} else {
  if (reportPath) {
    console.log(`[verify-cicd-cutover-readiness] report=${reportPath}`);
  }
  render(summary);
}

if (strict && !summary.ok) {
  process.exit(1);
}
