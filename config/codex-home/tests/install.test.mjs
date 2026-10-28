import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { doctor } from '../scripts/doctor.mjs';
import { install } from '../scripts/install.mjs';

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');

function options(codexHome, overrides = {}) {
  return {
    repositoryRoot,
    codexHome,
    apply: true,
    withOrcaHooks: true,
    installIntegrations: false,
    json: true,
    ...overrides,
  };
}

test('dry-run is read-only', async t => {
  const parent = await mkdtemp(resolve(tmpdir(), 'collab-codex-home-dry-run-'));
  const codexHome = resolve(parent, 'codex-home');
  t.after(() => rm(parent, { recursive: true, force: true }));

  const report = await install(options(codexHome, { apply: false }));

  assert.equal(report.mode, 'dry-run');
  assert.equal(
    report.files.every(file => file.state === 'create'),
    true,
  );
  await assert.rejects(readFile(resolve(codexHome, 'AGENTS.md'), 'utf8'), /ENOENT/);
});

test('integration reconciliation remains planned during dry-run', async t => {
  const parent = await mkdtemp(resolve(tmpdir(), 'collab-codex-home-integrations-'));
  const codexHome = resolve(parent, 'codex-home');
  t.after(() => rm(parent, { recursive: true, force: true }));

  const report = await install(options(codexHome, { apply: false, installIntegrations: true }));

  assert.equal(report.integrations.state, 'planned');
  assert.deepEqual(report.integrations.plugins, ['figma@openai-curated', 'github@openai-curated']);
  await assert.rejects(readFile(resolve(codexHome, 'config.toml'), 'utf8'), /ENOENT/);
});

test('apply is idempotent and produces a verifiable temporary Codex home', async t => {
  const codexHome = await mkdtemp(resolve(tmpdir(), 'collab-codex-home-apply-'));
  t.after(() => rm(codexHome, { recursive: true, force: true }));

  const first = await install(options(codexHome));
  const second = await install(options(codexHome));
  const validation = await doctor({ repositoryRoot, codexHome, sourceOnly: false });

  assert.equal(
    first.files.some(file => file.state === 'create'),
    true,
  );
  assert.equal(
    second.files.every(file => file.state === 'unchanged'),
    true,
  );
  assert.equal(validation.valid, true, validation.findings.join(', '));

  const agents = await readFile(resolve(codexHome, 'AGENTS.md'), 'utf8');
  const profile = await readFile(resolve(codexHome, 'collab.config.toml'), 'utf8');
  assert.match(agents, new RegExp(repositoryRoot.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.doesNotMatch(agents, /\{\{REPOSITORY_ROOT\}\}/);
  assert.match(profile, /^model = "gpt-5\.6-sol"/m);
});

test('a drifted managed file is backed up before repair', async t => {
  const codexHome = await mkdtemp(resolve(tmpdir(), 'collab-codex-home-backup-'));
  t.after(() => rm(codexHome, { recursive: true, force: true }));
  await install(options(codexHome));
  const agentsPath = resolve(codexHome, 'AGENTS.md');
  await writeFile(agentsPath, 'local drift\n', 'utf8');

  const report = await install(options(codexHome));
  const agentsResult = report.files.find(file => file.id === 'operatingContract');

  assert.equal(agentsResult?.state, 'update');
  assert.ok(agentsResult?.backupPath);
  assert.equal(await readFile(agentsResult.backupPath, 'utf8'), 'local drift\n');
  assert.match(await readFile(agentsPath, 'utf8'), /^# Personal Codex Operating Contract/m);
});

test('managed-file symlinks are rejected', async t => {
  const parent = await mkdtemp(resolve(tmpdir(), 'collab-codex-home-symlink-'));
  const codexHome = resolve(parent, 'codex-home');
  const outside = resolve(parent, 'outside.md');
  t.after(() => rm(parent, { recursive: true, force: true }));
  await writeFile(outside, 'outside\n', 'utf8');
  await mkdir(codexHome, { recursive: true });
  await symlink(outside, resolve(codexHome, 'AGENTS.md'));

  await assert.rejects(install(options(codexHome)), /refusing to follow symbolic link/);
  assert.equal(await readFile(outside, 'utf8'), 'outside\n');
});
