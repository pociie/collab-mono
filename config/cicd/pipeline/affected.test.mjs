import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import {
  classifyVerificationImpact,
  resolveAffectedContext,
  turboAffectedArguments,
} from './affected.mjs';

test('resolves a pull request target branch to an explicit merge base', () => {
  const repo = createRepository();
  const integration = commit(repo, 'base.txt', 'base\n', 'base');
  git(repo, ['checkout', '-b', 'feature']);
  commit(repo, 'feature.txt', 'feature\n', 'feature');

  const context = resolveAffectedContext({
    cwd: repo,
    env: {
      CI_PIPELINE_EVENT: 'pull_request',
      CI_COMMIT_TARGET_BRANCH: 'integration',
    },
  });

  assert.equal(context.mode, 'affected');
  assert.equal(context.base, integration);
  assert.deepEqual(context.changedFiles, ['feature.txt']);
  assert.deepEqual(turboAffectedArguments(context), ['--filter', `...[${integration}]`]);
});

test('uses CICD_BASE_REF and escalates to a full run when it cannot resolve', () => {
  const repo = createRepository();
  const base = commit(repo, 'base.txt', 'base\n', 'base');
  commit(repo, 'next.txt', 'next\n', 'next');

  const affected = resolveAffectedContext({ cwd: repo, env: { CICD_BASE_REF: base } });
  assert.equal(affected.mode, 'affected');
  assert.equal(affected.base, base);

  const full = resolveAffectedContext({ cwd: repo, env: { CICD_BASE_REF: 'missing-ref' } });
  assert.equal(full.mode, 'full');
  assert.match(full.reason, /could not be resolved/);
});

test('does not mistake a feature commit parent for the pull request merge base', () => {
  const repo = createRepository();
  commit(repo, 'base.txt', 'base\n', 'base');
  git(repo, ['checkout', '-b', 'feature']);
  commit(repo, 'feature.txt', 'feature\n', 'feature');

  const context = resolveAffectedContext({
    cwd: repo,
    env: { CI_PIPELINE_EVENT: 'pull_request' },
  });

  assert.equal(context.mode, 'full');
  assert.match(context.reason, /merge base ancestry is unavailable/);
});

test('uses the first parent for a pushed merge instead of the previous PR pipeline head', () => {
  const repo = createRepository();
  commit(repo, 'base.txt', 'base\n', 'base');
  git(repo, ['checkout', '-b', 'feature']);
  const featureHead = commit(repo, 'feature.txt', 'feature\n', 'feature');
  git(repo, ['checkout', 'integration']);
  const firstParent = commit(repo, 'mainline.txt', 'mainline\n', 'mainline');
  git(repo, [
    '-c',
    'user.name=CI Test',
    '-c',
    'user.email=ci-test@example.invalid',
    'merge',
    '--no-ff',
    'feature',
    '-m',
    'merge feature',
  ]);

  const context = resolveAffectedContext({
    cwd: repo,
    env: {
      CI_PIPELINE_EVENT: 'push',
      CI_PREV_COMMIT_SHA: featureHead,
    },
    globalImpactMode: 'preserve',
  });

  assert.equal(context.mode, 'affected');
  assert.equal(context.base, firstParent);
  assert.equal(context.reason, 'push merge commit first parent');
  assert.deepEqual(context.changedFiles, ['feature.txt']);
});

test('global CI and build-graph changes escalate affected verification to full', () => {
  assert.deepEqual(classifyVerificationImpact(['apps/example/src/index.ts']), {
    classification: 'local',
    reasons: [],
  });
  assert.deepEqual(
    classifyVerificationImpact(['config/cicd/pipeline/affected.mjs', 'apps/example/tsconfig.json']),
    {
      classification: 'global',
      reasons: ['config/cicd/pipeline/affected.mjs', 'apps/example/tsconfig.json'],
    },
  );
});

test('affected selector changes cannot narrow their own verification scope', () => {
  const repo = createRepository();
  const base = commit(repo, 'source.ts', 'export const value = 1;\n', 'base');
  writeRepositoryFile(repo, 'config/cicd/pipeline/affected.mjs', 'changed\n');
  git(repo, ['add', 'config/cicd/pipeline/affected.mjs']);
  git(repo, [
    '-c',
    'user.name=CI Test',
    '-c',
    'user.email=ci-test@example.invalid',
    'commit',
    '-m',
    'change selector',
  ]);

  const context = resolveAffectedContext({ cwd: repo, env: { CICD_BASE_REF: base } });
  assert.equal(context.mode, 'full');
  assert.equal(context.impact.classification, 'global');
  assert.match(context.reason, /global-impact change/);
});

test('preserves exact changed packages for task-local coverage without weakening global checks', () => {
  const repo = createRepository();
  const base = commit(repo, 'source.ts', 'export const value = 1;\n', 'base');
  writeRepositoryFile(repo, 'config/cicd/pipeline/affected.mjs', 'changed\n');
  git(repo, ['add', 'config/cicd/pipeline/affected.mjs']);
  git(repo, [
    '-c',
    'user.name=CI Test',
    '-c',
    'user.email=ci-test@example.invalid',
    'commit',
    '-m',
    'change selector',
  ]);

  const context = resolveAffectedContext({
    cwd: repo,
    env: { CICD_BASE_REF: base },
    globalImpactMode: 'preserve',
  });

  assert.equal(context.mode, 'affected');
  assert.equal(context.base, base);
  assert.equal(context.impact.classification, 'global');
  assert.deepEqual(context.changedFiles, ['config/cicd/pipeline/affected.mjs']);
});

function createRepository() {
  const repo = mkdtempSync(join(tmpdir(), 'collab-cicd-affected-'));
  git(repo, ['init', '-b', 'integration']);
  return repo;
}

function commit(repo, fileName, contents, message) {
  writeRepositoryFile(repo, fileName, contents);
  git(repo, ['add', fileName]);
  git(repo, [
    '-c',
    'user.name=CI Test',
    '-c',
    'user.email=ci-test@example.invalid',
    'commit',
    '-m',
    message,
  ]);
  return git(repo, ['rev-parse', 'HEAD']).trim();
}

function writeRepositoryFile(repo, fileName, contents) {
  const filePath = join(repo, fileName);
  mkdirSync(dirname(filePath), { recursive: true });
  writeFileSync(filePath, contents);
}

function git(cwd, args) {
  return execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
}
