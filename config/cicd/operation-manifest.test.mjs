import assert from 'node:assert/strict';
import test from 'node:test';
import { parseCicdYamlContract } from './operation-manifest.mjs';
import {
  createVerificationRunner,
  parseVerificationActionId,
  verificationCommand,
  verificationOperation,
  verificationOperationSchema,
} from './scripts/core/verification-operation.mjs';

test('loads one immutable concern-owned operation from YAML', () => {
  assert.deepEqual(verificationCommand('test'), [
    'node',
    'config/cicd/scripts/core/run-verification.mjs',
    'test',
  ]);
  assert.equal(verificationOperation.actions.test.steps[0]?.kind, 'workspace-tasks');
  assert.equal(Object.isFrozen(verificationOperation), true);
  assert.equal(Object.isFrozen(verificationOperation.actions), true);
});

test('keeps action identity declarative instead of enumerating it in the schema', () => {
  const source = `
schemaVersion: collab-verification-operation/v1
id: verification
entry:
  command: [node, custom-entry.mjs]
resources:
  typecheckProject: config/cicd/tsconfig.json
outputs: {}
actions:
  custom-check:
    steps:
      - command: [node, custom-check.mjs]
`;
  const operation = parseCicdYamlContract(
    source,
    verificationOperationSchema,
    'test verification operation',
  );

  assert.equal(operation.actions['custom-check']?.steps[0]?.kind, 'process');
});

test('keeps CI definition validation separate from source quality', () => {
  assert.deepEqual(
    verificationOperation.actions['ci-definition'].steps.map(step => step.command),
    [
      ['node', 'config/cicd/scripts/woodpecker/validate-woodpecker-workflows.mjs'],
      [
        'node',
        'config/cicd/scripts/woodpecker/validate-woodpecker-required-checks.mjs',
        '--strict',
      ],
    ],
  );
});

test('injects one execution environment and folds materialized steps in order', () => {
  const events = [];
  const environment = Object.freeze({
    runCommand: (command, args) => events.push(['command', command, ...args]),
    runWorkspaceTasks: (tasks, options) =>
      events.push(['workspace', ...tasks, options?.continueOnError ?? false]),
    selectWorkspacePackages: scope => {
      events.push(['scope', scope]);
      return scope === 'coverage-packages' ? ['@collab/example'] : null;
    },
    materializeProgram: program => {
      events.push(['program', program]);
      return [];
    },
  });
  const run = createVerificationRunner(environment);

  run('coverage', { affected: true });

  assert.deepEqual(events, [
    [
      'command',
      'node',
      'config/cicd/scripts/reports/audit-test-coverage-readiness.mjs',
      '--require-coverage-gate',
      '--strict',
    ],
    ['scope', 'coverage-packages'],
    ['workspace', 'coverage', true],
  ]);
});

test('resolves action admission from the loaded operation', () => {
  assert.equal(parseVerificationActionId('quality'), 'quality');
  assert.throws(() => parseVerificationActionId('not-declared'), /Unknown verification action/);
});

test('rejects duplicate YAML keys and repository path traversal', () => {
  const duplicateAction = `
schemaVersion: collab-verification-operation/v1
id: verification
entry: { command: [node, entry.mjs] }
resources: { typecheckProject: config/cicd/tsconfig.json }
outputs: {}
actions:
  check: { steps: [{ command: [node, check.mjs] }] }
  check: { steps: [{ command: [node, other.mjs] }] }
`;
  assert.throws(
    () =>
      parseCicdYamlContract(duplicateAction, verificationOperationSchema, 'duplicate operation'),
    /Map keys must be unique/,
  );

  const traversal = `
schemaVersion: collab-verification-operation/v1
id: verification
entry: { command: [node, entry.mjs] }
resources: { typecheckProject: ../outside.json }
outputs: {}
actions:
  check: { steps: [{ command: [node, check.mjs] }] }
`;
  assert.throws(
    () => parseCicdYamlContract(traversal, verificationOperationSchema, 'traversal operation'),
    /path must not contain traversal segments/,
  );
});
