import assert from 'node:assert/strict';
import test from 'node:test';
import { resolveAffectedServices } from './affected-services.mjs';

const target = {
  services: [
    { id: 'web', package: '@collab/app-web' },
    { id: 'workspace', package: '@collab/app-board' },
    { id: 'workspace-rsc', package: '@collab/app-board' },
    { id: 'team', package: '@collab/app-admin' },
    { id: 'team-rsc', package: '@collab/app-admin' },
    { id: 'chat', package: '@collab/app-chat-gateway' },
    { id: 'chat-rsc', package: '@collab/app-chat-gateway' },
    { id: 'report', package: '@collab/service-reporting' },
    { id: 'report-rsc', package: '@collab/service-reporting' },
  ],
  restartGroups: [
    {
      id: 'session-authority',
      services: ['workspace', 'workspace-rsc', 'team', 'team-rsc', 'chat', 'chat-rsc'],
    },
    { id: 'reporting-runtime', services: ['web', 'report', 'report-rsc'] },
  ],
};

const graph = new Map([
  ['@collab/app-web', new Set(['@collab/app-admin', '@collab/app-board'])],
  ['@collab/app-board', new Set(['@collab/app-admin', '@collab/feature-workspace-model'])],
  ['@collab/app-admin', new Set(['@collab/feature-team-collaboration'])],
  ['@collab/app-chat-gateway', new Set(['@collab/feature-workspace-model'])],
  ['@collab/service-reporting', new Set()],
  ['@collab/feature-workspace-model', new Set()],
  ['@collab/feature-team-collaboration', new Set()],
]);

test('restarts the web-owned reporting runtime for a React application change', () => {
  const result = resolveAffectedServices({
    changedFiles: ['apps/web/react/src/App.tsx', '.env.example'],
    target,
    workspaceGraph: graph,
  });
  assert.equal(result.mode, 'selected');
  assert.deepEqual(result.changedPackages, ['@collab/app-web']);
  assert.deepEqual(result.serviceIds, ['web', 'report', 'report-rsc']);
});

test('expands an Admin change through consumers and the session authority restart group', () => {
  const result = resolveAffectedServices({
    changedFiles: ['apps/components/generic-sub-domain/admin/main.ts'],
    target,
    workspaceGraph: graph,
  });
  assert.deepEqual(result.serviceIds, [
    'web',
    'workspace',
    'workspace-rsc',
    'team',
    'team-rsc',
    'chat',
    'chat-rsc',
    'report',
    'report-rsc',
  ]);
});

test('treats templates and documentation as no-runtime changes', () => {
  const result = resolveAffectedServices({
    changedFiles: ['.env.example', 'docs/operations/example.md'],
    target,
    workspaceGraph: graph,
  });
  assert.equal(result.mode, 'none');
  assert.deepEqual(result.serviceIds, []);
});

test('expands runtime-wide configuration and unknown app paths to all services', () => {
  const global = resolveAffectedServices({
    changedFiles: ['turbo.json'],
    target,
    workspaceGraph: graph,
  });
  assert.equal(global.mode, 'all');
  assert.deepEqual(
    global.serviceIds,
    target.services.map(service => service.id),
  );

  const unknown = resolveAffectedServices({
    changedFiles: ['apps/unknown-runtime/main.ts'],
    target,
    workspaceGraph: graph,
  });
  assert.equal(unknown.mode, 'all');
});
