#!/usr/bin/env node

import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import { resolveLoopProfile } from './resolve_loop_profile.mjs';

async function fixture() {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'loop-resolver-'));
  await fs.writeFile(path.join(root, 'plan.md'), '# Plan\n');
  await fs.writeFile(path.join(root, 'evidence.json'), '{}\n');
  await fs.mkdir(path.join(root, 'loops', 'primary'), { recursive: true });
  await fs.mkdir(path.join(root, 'loops', 'evidence'), { recursive: true });
  await fs.mkdir(path.join(root, 'loops', 'optional'), { recursive: true });
  await fs.writeFile(
    path.join(root, 'loops', 'primary', 'loop.yaml'),
    'schema: harness-loop/v1\nid: primary\nstatus: report_only\nprerequisites:\n  - loopRef: loops/evidence\n    outputs:\n      - snapshot\nentrypoint:\n  structure: primary.md\noutputs:\n  expected:\n    - decision\n',
  );
  for (const name of ['evidence', 'optional']) {
    await fs.writeFile(
      path.join(root, 'loops', name, 'loop.yaml'),
      `schema: harness-loop/v1\nid: ${name}\nstatus: report_only\nentrypoint:\n  structure: ${name}.md\n`,
    );
  }
  const profile = {
    schemaVersion: 'collab-loop-execution-profile/v1',
    repositoryRoot: '.',
    planRef: 'plan.md',
    artifactRoot: 'artifacts/run',
    cacheRoot: 'artifacts/cache',
    evidenceSourceConfigRef: 'evidence.json',
    selectedLoops: [
      {
        loopRef: 'loops/evidence',
        participation: 'prerequisite',
        activation: 'required',
        phaseRefs: ['*'],
        whenSignals: [],
        responsibility: 'snapshot',
      },
      {
        loopRef: 'loops/primary',
        participation: 'primary',
        activation: 'required',
        phaseRefs: ['*'],
        whenSignals: [],
        responsibility: 'decision',
      },
      {
        loopRef: 'loops/optional',
        participation: 'conditional',
        activation: 'conditional',
        phaseRefs: ['phase-1'],
        whenSignals: ['optional-needed'],
        responsibility: 'optional review',
      },
    ],
    prerequisiteDecisions: [
      {
        loopRef: 'loops/primary',
        prerequisiteLoopRef: 'loops/evidence',
        decision: 'selected',
        reason: 'shared evidence',
      },
    ],
    phaseBindings: [
      {
        phaseRef: 'phase-1',
        loopRefs: ['loops/evidence', 'loops/primary'],
        conditionalLoopRefs: ['loops/optional'],
        requiredOutputs: ['snapshot'],
        handoff: 'continue',
      },
    ],
    executionPolicy: {
      defaultMode: 'local_coordinator_only',
      fallbackModes: [],
      maxParallelWorkers: 1,
      maxRevisionCycles: 1,
      reportOnly: true,
    },
    runtimeMemoryIntegration: {
      status: 'adapter_required',
      mode: 'portable-artifact-with-adapter',
    },
  };
  const profilePath = path.join(root, 'profile.json');
  await fs.writeFile(profilePath, JSON.stringify(profile));
  return { root, profile, profilePath };
}

test('resolves required loops and declared prerequisite', async () => {
  const { profilePath } = await fixture();
  const { report } = await resolveLoopProfile({ profilePath, phaseRef: 'phase-1' });
  assert.equal(report.status, 'ready');
  assert.deepEqual(
    report.selectedLoops.map(loop => loop.loopId),
    ['evidence', 'primary'],
  );
  assert.equal(report.prerequisites[0].status, 'satisfied');
  assert.equal(report.inactiveLoops[0].loopId, 'optional');
  assert.equal(report.runtimeMemoryIntegration.status, 'adapter_required');
});

test('selects conditional loop only from an explicit signal', async () => {
  const { profilePath } = await fixture();
  const { report } = await resolveLoopProfile({
    profilePath,
    phaseRef: 'phase-1',
    signals: ['optional-needed'],
  });
  assert.equal(report.status, 'ready');
  assert.deepEqual(
    report.selectedLoops.map(loop => loop.loopId),
    ['evidence', 'primary', 'optional'],
  );
});

test('normalizes the deprecated future-session field without making it canonical output', async () => {
  const { profile, profilePath } = await fixture();
  delete profile.runtimeMemoryIntegration;
  profile.futureSessionIntegration = {
    status: 'unavailable:not-discovered',
    mode: 'portable-artifact-only',
  };
  await fs.writeFile(profilePath, JSON.stringify(profile));
  const { report } = await resolveLoopProfile({ profilePath, phaseRef: 'phase-1' });
  assert.equal(report.runtimeMemoryIntegration.status, 'adapter_required');
  assert.match(report.warnings[0], /deprecated/);
  assert.equal(report.futureSessionIntegration, undefined);
});

test('blocks when a declared prerequisite decision is missing', async () => {
  const { profile, profilePath } = await fixture();
  profile.prerequisiteDecisions = [];
  await fs.writeFile(profilePath, JSON.stringify(profile));
  const { report } = await resolveLoopProfile({ profilePath, phaseRef: 'phase-1' });
  assert.equal(report.status, 'blocked');
  assert.match(report.issues[0], /missing prerequisite decision/);
});
