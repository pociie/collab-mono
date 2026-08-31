import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import test from 'node:test';
import {
  parseAffectedPackageNames,
  selectionArguments,
  selectPackages,
} from './run-turbo-task.mjs';

const fullContext = {
  mode: 'full',
  base: null,
  head: null,
  filter: null,
  reason: 'test',
  changedFiles: [],
};

const affectedContext = {
  mode: 'affected',
  base: 'base-sha',
  head: 'head-sha',
  filter: '...[base-sha]',
  reason: 'test',
  changedFiles: [],
};

test('selection arguments use guard-clause behavior for each explicit state', () => {
  assert.deepEqual(selectionArguments({ kind: 'turbo-graph' }, true, affectedContext), [
    '--filter',
    '...[base-sha]',
  ]);
  assert.deepEqual(
    selectionArguments(
      { kind: 'packages', names: ['@collab/a', '@collab/b'] },
      true,
      affectedContext,
    ),
    ['--filter=@collab/a', '--filter=@collab/b'],
  );
  assert.deepEqual(
    selectionArguments({ kind: 'skip', reason: 'nothing affected' }, true, affectedContext),
    [],
  );
});

test('package selection replaces null sentinels with named result states', () => {
  assert.deepEqual(selectPackages([], fullContext), { kind: 'turbo-graph' });
  assert.deepEqual(selectPackages(['@collab/a'], fullContext), {
    kind: 'packages',
    names: ['@collab/a'],
  });
});

test('Turbo affected output is runtime validated before package names are consumed', () => {
  const valid = parseAffectedPackageNames(
    JSON.stringify({
      data: {
        affectedPackages: {
          items: [{ name: '@collab/a' }, { name: '@collab/b' }],
        },
      },
    }),
  );
  assert.equal(valid.ok, true);
  assert.deepEqual([...valid.value], ['@collab/a', '@collab/b']);

  const invalid = parseAffectedPackageNames(
    JSON.stringify({ data: { affectedPackages: { items: [{ id: '@collab/a' }] } } }),
  );
  assert.equal(invalid.ok, false);
  assert.match(invalid.error, /does not match its contract/);
});

test('installed Turbo package query satisfies the affected package contract', () => {
  const result = spawnSync(
    'npm',
    [
      'exec',
      '--offline',
      '--',
      'turbo',
      'query',
      'affected',
      '--packages',
      '--base',
      'HEAD',
      '--head',
      'HEAD',
    ],
    { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
  );

  assert.equal(result.status, 0, result.stderr);
  const parsed = parseAffectedPackageNames(result.stdout);
  assert.equal(parsed.ok, true, parsed.ok ? undefined : parsed.error);
});
