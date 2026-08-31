import assert from 'node:assert/strict';
import test from 'node:test';
import {
  defineFileCompliance,
  evaluateFileCompliance,
  withFileRequirements,
} from './file-compliance.mjs';

const repository = Object.freeze({
  pathKind: path => {
    if (path === 'config/present.yml') return 'file';
    if (path === 'config/example') return 'directory';
    return 'missing';
  },
  readText: path => (path === 'config/present.yml' ? 'required marker' : ''),
});

test('evaluates declarative file requirements through an injected repository view', () => {
  const compliance = defineFileCompliance({
    schemaVersion: 'collab-file-compliance/v1',
    id: 'example-readiness',
    requirements: [
      { kind: 'file_exists', id: 'present', path: 'config/present.yml', required: true },
      {
        kind: 'directory_exists',
        id: 'directory',
        path: 'config/example',
        required: true,
      },
      {
        kind: 'file_contains',
        id: 'marker',
        path: 'config/present.yml',
        text: 'required marker',
        required: true,
      },
      { kind: 'file_not_exists', id: 'legacy', path: 'config/legacy.yml', required: true },
    ],
  });

  assert.equal(
    evaluateFileCompliance(compliance, repository).every(result => result.satisfied),
    true,
  );
  assert.equal(Object.isFrozen(compliance.requirements), true);
});

test('returns a stable reason and supports optional requirements', () => {
  const compliance = defineFileCompliance({
    schemaVersion: 'collab-file-compliance/v1',
    id: 'missing-readiness',
    requirements: [
      { kind: 'file_exists', id: 'required', path: 'config/missing.yml', required: true },
      { kind: 'file_exists', id: 'optional', path: 'config/optional.yml', required: false },
    ],
  });
  const [required, optional] = evaluateFileCompliance(compliance, repository);

  assert.deepEqual(required, {
    id: 'required',
    kind: 'file_exists',
    path: 'config/missing.yml',
    satisfied: false,
    reason: 'Required file is missing: config/missing.yml',
  });
  assert.equal(optional?.satisfied, true);
});

test('adds dynamic requirements immutably and rejects invalid declarations', () => {
  const compliance = defineFileCompliance({
    schemaVersion: 'collab-file-compliance/v1',
    id: 'base',
    requirements: [
      { kind: 'file_exists', id: 'base-file', path: 'config/base.yml', required: true },
    ],
  });
  const extended = withFileRequirements(compliance, [
    { kind: 'file_exists', id: 'target', path: 'config/target.yml', required: true },
  ]);

  assert.equal(compliance.requirements.length, 1);
  assert.equal(extended.requirements.length, 2);
  assert.throws(
    () =>
      withFileRequirements(compliance, [
        { kind: 'file_exists', id: 'base-file', path: '../outside.yml', required: true },
      ]),
    /path must not contain traversal segments|file requirement ids must be unique/,
  );
});
