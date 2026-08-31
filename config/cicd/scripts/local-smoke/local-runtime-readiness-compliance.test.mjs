import assert from 'node:assert/strict';
import test from 'node:test';
import { localRuntimeReadinessCompliance } from './local-runtime-readiness-compliance.mjs';

test('loads declarative local runtime requirements and injects the selected target', () => {
  const compliance = localRuntimeReadinessCompliance('macbook-local');
  const target = compliance.requirements.find(
    requirement => requirement.id === 'deployment-target',
  );

  assert.deepEqual(target, {
    kind: 'file_exists',
    id: 'deployment-target',
    path: 'config/deploy/targets/macbook-local.json',
    required: true,
  });
  assert.ok(compliance.requirements.every(requirement => requirement.kind === 'file_exists'));
  assert.equal(Object.isFrozen(compliance.requirements), true);
});
