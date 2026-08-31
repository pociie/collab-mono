import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { workspaceTestSelection } from './test-selection.mjs';

test('test selection prevents test and executable coverage from running the same package twice', t => {
  const cwd = join(tmpdir(), `collab-ci-test-selection-${process.pid}-${Date.now()}`);
  t.after(() => import('node:fs').then(({ rmSync }) => rmSync(cwd, { recursive: true })));
  writePackage(cwd, '.', {
    name: 'root',
    workspaces: [
      'packages/unit',
      'packages/covered',
      'packages/coverage-alias-only',
      'packages/proxy',
    ],
  });
  writePackage(cwd, 'packages/unit', { name: '@example/unit', scripts: { test: 'vitest run' } });
  writePackage(cwd, 'packages/covered', {
    name: '@example/covered',
    scripts: { test: 'vitest run', coverage: 'vitest run --coverage' },
  });
  writePackage(cwd, 'packages/coverage-alias-only', {
    name: '@example/coverage-alias-only',
    scripts: { test: 'vitest run', 'test:coverage': 'vitest run --coverage' },
  });
  writePackage(cwd, 'packages/proxy', {
    name: '@example/proxy',
    scripts: { test: 'npm --prefix ../covered test' },
  });

  assert.deepEqual(
    workspaceTestSelection({
      cwd,
      testCoverageDelegates: {
        '@example/proxy': {
          coverageOwner: '@example/covered',
          testCommand: 'npm --prefix ../covered test',
        },
      },
    }),
    {
      standaloneTestPackageNames: ['@example/coverage-alias-only', '@example/unit'],
      coveragePackageNames: ['@example/covered'],
      delegatedTestPackageNames: ['@example/proxy'],
    },
  );
});

test('test selection rejects a delegated command that drifted', t => {
  const cwd = join(tmpdir(), `collab-ci-test-selection-drift-${process.pid}-${Date.now()}`);
  t.after(() => import('node:fs').then(({ rmSync }) => rmSync(cwd, { recursive: true })));
  writePackage(cwd, '.', { name: 'root', workspaces: ['packages/covered', 'packages/proxy'] });
  writePackage(cwd, 'packages/covered', {
    name: '@example/covered',
    scripts: { coverage: 'vitest run --coverage' },
  });
  writePackage(cwd, 'packages/proxy', {
    name: '@example/proxy',
    scripts: { test: 'vitest run' },
  });

  assert.throws(
    () =>
      workspaceTestSelection({
        cwd,
        testCoverageDelegates: {
          '@example/proxy': {
            coverageOwner: '@example/covered',
            testCommand: 'npm --prefix ../covered test',
          },
        },
      }),
    /delegated test command drifted/,
  );
});

function writePackage(cwd, packageDirectory, value) {
  const directory = join(cwd, packageDirectory);
  mkdirSync(directory, { recursive: true });
  writeFileSync(join(directory, 'package.json'), `${JSON.stringify(value, null, 2)}\n`);
}
