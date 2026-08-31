import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import {
  parseAffectedPackageNames,
  runtimeEmissionSignature,
  selectChangedPackageOwners,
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

test('global-impact coverage selects exact longest workspace owners', () => {
  const root = mkdtempSync(join(tmpdir(), 'collab-cicd-package-owners-'));
  writeJson(join(root, 'package.json'), {
    workspaces: ['apps/infra', 'apps/infra/gateway', 'apps/feature'],
  });
  writeJson(join(root, 'apps/infra/package.json'), { name: '@collab/infra' });
  writeJson(join(root, 'apps/infra/gateway/package.json'), { name: '@collab/gateway' });
  writeJson(join(root, 'apps/feature/package.json'), { name: '@collab/feature' });

  assert.deepEqual(
    selectChangedPackageOwners(
      ['@collab/infra', '@collab/gateway', '@collab/feature'],
      [
        'config/cicd/pipeline/definition.mjs',
        'apps/infra/gateway/src/index.ts',
        'apps/feature/test/example.test.ts',
      ],
      root,
    ),
    ['@collab/gateway', '@collab/feature'],
  );
});

test('runtime emission ignores type-only imports and unused catch bindings', () => {
  const ordinaryImport = `import { type Contract, Runtime } from './runtime.js';\nexport function run(): Contract { try { return Runtime.run(); } catch (error) { return Runtime.empty(); } }\n`;
  const typeImport = `import { Runtime, type Contract } from './runtime.js';\nexport function run(): Contract { try { return Runtime.run(); } catch { return Runtime.empty(); } }\n`;
  const behavioralChange = typeImport.replace('Runtime.empty()', 'Runtime.retry()');

  assert.equal(
    runtimeEmissionSignature(ordinaryImport, 'runtime.ts'),
    runtimeEmissionSignature(typeImport, 'runtime.ts'),
  );
  assert.notEqual(
    runtimeEmissionSignature(typeImport, 'runtime.ts'),
    runtimeEmissionSignature(behavioralChange, 'runtime.ts'),
  );
});

function writeJson(filePath, value) {
  mkdirSync(join(filePath, '..'), { recursive: true });
  writeFileSync(filePath, `${JSON.stringify(value)}\n`);
}
