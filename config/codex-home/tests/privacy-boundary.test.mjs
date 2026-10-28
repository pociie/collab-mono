import assert from 'node:assert/strict';
import { dirname, resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { loadBundle, validatePortablePayloads } from '../scripts/common.mjs';

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');

test('tracked portable payloads contain no local trust, absolute home, or credential state', async () => {
  const bundle = await loadBundle(repositoryRoot);

  assert.deepEqual(validatePortablePayloads(bundle.payloads), []);
  assert.equal(bundle.payloads.operatingContractTemplate.includes('{{REPOSITORY_ROOT}}'), true);
  assert.equal(bundle.manifest.profile.target, 'collab.config.toml');
  assert.equal(bundle.manifest.operatingContract.target, 'AGENTS.md');
});

test('privacy validator rejects representative secret and machine-local inputs', () => {
  const findings = validatePortablePayloads({
    profile: '[projects."/Users/example/project"]\ntrust_level = "trusted"\n',
    operatingContractTemplate: 'token = "sk-exampleexampleexample"\n',
    hooks: '[hooks.state."/home/example/script"]\n',
  });

  assert.ok(findings.includes('profile:absolute-user-path'));
  assert.ok(findings.includes('profile:project-trust-state'));
  assert.ok(findings.includes('operatingContractTemplate:openai-api-key'));
  assert.ok(findings.includes('operatingContractTemplate:repository-root-placeholder-missing'));
  assert.ok(findings.includes('hooks:absolute-user-path'));
  assert.ok(findings.includes('hooks:hook-trust-state'));
});

test('manifest records the non-distribution boundary explicitly', async () => {
  const bundle = await loadBundle(repositoryRoot);
  const excluded = bundle.manifest.privacyBoundary.neverDistribute;

  for (const required of [
    'auth.json',
    'sessions/',
    'history.jsonl',
    '*.db',
    'project trust entries',
    'hook trust hashes',
    'OAuth state',
  ]) {
    assert.ok(excluded.includes(required), `missing privacy exclusion: ${required}`);
  }
});
