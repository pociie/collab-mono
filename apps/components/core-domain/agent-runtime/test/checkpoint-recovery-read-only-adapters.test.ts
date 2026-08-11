import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { NodeRecoveryPlanningArtifactReader } from '../adapters/outbound/recovery-planning/node-recovery-planning-artifact-reader.js';
import {
  ReadOnlyGitRecoveryPlanningSourceStateReader,
  type ReadOnlyGitCommand,
} from '../adapters/outbound/recovery-planning/read-only-git-recovery-planning-source-state-reader.js';
import { RecoveryPlanningWorkspaceStateReader } from '../application/use-cases/work-checkpoint-recovery/recovery-planning-workspace-state-reader.js';
import type { WorkCheckpointSnapshot } from '../domain/work-history/work-checkpoint.js';

const roots: string[] = [];

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

function sha256(value: string | Uint8Array): string {
  return createHash('sha256').update(value).digest('hex');
}

function fixture(): {
  root: string;
  artifacts: string;
  checkpoint: WorkCheckpointSnapshot;
} {
  const root = mkdtempSync(join(tmpdir(), 'collab-recovery-planning-'));
  roots.push(root);
  const artifacts = join(root, '.checkpoint-objects');
  mkdirSync(artifacts);
  execFileSync('git', ['init', '--quiet'], { cwd: root });
  execFileSync('git', ['config', 'user.email', 'recovery@example.test'], { cwd: root });
  execFileSync('git', ['config', 'user.name', 'Recovery Test'], { cwd: root });

  const originalText = 'checkpoint text\n';
  const originalBinary = Uint8Array.from([0, 1, 2, 3]);
  const originalDeleted = 'delete me\n';
  writeFileSync(join(root, 'text.txt'), originalText);
  writeFileSync(join(root, 'binary.dat'), originalBinary);
  writeFileSync(join(root, 'deleted.txt'), originalDeleted);
  writeFileSync(join(root, 'unrelated.txt'), 'unchanged\n');
  execFileSync('git', ['add', '.'], { cwd: root });
  execFileSync('git', ['commit', '--quiet', '-m', 'fixture'], { cwd: root });

  writeFileSync(join(artifacts, 'text'), originalText);
  writeFileSync(join(artifacts, 'binary'), originalBinary);
  writeFileSync(join(artifacts, 'deleted'), originalDeleted);

  return {
    root,
    artifacts,
    checkpoint: {
      checkpointId: 'checkpoint-1',
      checkpointKind: 'validation',
      sessionRef: 'session-1',
      sliceRef: 'slice-1',
      runRef: 'run-1',
      recoveryEpoch: 1,
      canonicalEventOffset: 10,
      sessionSequence: 8,
      sessionRevision: 3,
      projectionRevision: 3,
      stateDigest: sha256('checkpoint-state'),
      resourceSnapshots: [
        {
          resourceRef: 'text.txt',
          ownershipClaimRef: 'claim:text',
          contentDigest: sha256(originalText),
          artifactRef: 'text',
          recovery: 'restorable',
        },
        {
          resourceRef: 'binary.dat',
          ownershipClaimRef: 'claim:binary',
          contentDigest: sha256(originalBinary),
          artifactRef: 'binary',
          recovery: 'restorable',
        },
        {
          resourceRef: 'deleted.txt',
          ownershipClaimRef: 'claim:deleted',
          contentDigest: sha256(originalDeleted),
          artifactRef: 'deleted',
          recovery: 'restorable',
        },
      ],
      validationRefs: ['validation:focused'],
      decisionRefs: [],
      externalEffectRefs: [],
      continuationRef: 'continuation:1',
      createdAt: '2026-08-10T00:00:00.000Z',
      createdBy: 'agent:coordinator',
    },
  };
}

describe('read-only checkpoint recovery planning adapters', () => {
  it('classifies owned text/binary/new/deleted drift and preserves unrelated dirty paths', async () => {
    const { root, artifacts, checkpoint } = fixture();
    writeFileSync(join(root, 'text.txt'), 'changed text\n');
    writeFileSync(join(root, 'binary.dat'), Uint8Array.from([0, 9, 8, 7]));
    rmSync(join(root, 'deleted.txt'));
    writeFileSync(join(root, 'created.txt'), 'new owned path\n');
    writeFileSync(join(root, 'unrelated.txt'), 'unrelated change\n');
    const commands: ReadOnlyGitCommand[] = [];
    const statusBefore = execFileSync(
      'git',
      ['--no-optional-locks', 'status', '--porcelain=v1', '-z', '--untracked-files=all'],
      { cwd: root },
    );
    const source = new ReadOnlyGitRecoveryPlanningSourceStateReader({
      workspaceRoot: root,
      listOwnedResourceRefs: async () => ['created.txt'],
      runGit: command => {
        commands.push(command);
        return execFileSync('git', [...command.args], { cwd: command.cwd });
      },
    });
    const workspace = new RecoveryPlanningWorkspaceStateReader(
      {
        inspectSessionState: async () => ({
          sessionRef: 'session-1',
          sessionRevision: 4,
          recoveryEpoch: 1,
          canonicalEventOffset: 12,
          projectionCanonicalEventOffset: 12,
          projectionRevision: 4,
          projectionCursorRef: 'projection:generation-4',
          projectionState: 'fresh',
          stateDigest: sha256('current-state'),
          workspaceIdentityRef: 'workspace:fixture',
          inspectedAt: '2026-08-10T00:00:00.000Z',
          planExpiresAt: '2026-08-10T01:00:00.000Z',
          claimSetDigest: sha256('claims'),
          externalEffectSetDigest: sha256('effects'),
          authorityDecision: {
            decisionRef: 'decision:approved',
            scopeRef: 'scope:recovery',
            outcome: 'approved',
          },
          externalEffects: [],
        }),
      },
      source,
      new NodeRecoveryPlanningArtifactReader({ artifactRoot: artifacts }),
    );

    const inspected = await workspace.inspectRecoveryState({
      sessionRef: 'session-1',
      checkpoint,
    });

    expect(inspected.sourceInspectionState).toBe('ready');
    expect(inspected.resourceDrift).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          resourceRef: 'text.txt',
          change: 'changed',
          ownership: 'owned',
          contentKind: 'text',
          checkpointArtifactState: 'available',
        }),
        expect.objectContaining({
          resourceRef: 'binary.dat',
          change: 'changed',
          ownership: 'owned',
          contentKind: 'binary',
          checkpointArtifactState: 'available',
        }),
        expect.objectContaining({
          resourceRef: 'deleted.txt',
          change: 'deleted',
          ownership: 'owned',
          checkpointArtifactState: 'available',
        }),
        expect.objectContaining({
          resourceRef: 'created.txt',
          change: 'added',
          ownership: 'owned',
          checkpointArtifactState: 'not_required',
        }),
        expect.objectContaining({
          resourceRef: 'unrelated.txt',
          change: 'changed',
          ownership: 'unowned',
        }),
      ]),
    );
    expect(commands.map(command => command.args)).toEqual([
      ['--no-optional-locks', 'status', '--porcelain=v1', '-z', '--untracked-files=all'],
      ['--no-optional-locks', 'rev-parse', '--verify', 'HEAD'],
    ]);
    expect(
      execFileSync(
        'git',
        ['--no-optional-locks', 'status', '--porcelain=v1', '-z', '--untracked-files=all'],
        { cwd: root },
      ),
    ).toEqual(statusBefore);
  });

  it('reports missing, corrupt, traversal, and symlink artifacts without following them', async () => {
    const { root, artifacts, checkpoint } = fixture();
    writeFileSync(join(artifacts, 'text'), 'corrupt');
    rmSync(join(artifacts, 'binary'));
    rmSync(join(artifacts, 'deleted'));
    const outside = join(root, 'outside');
    writeFileSync(outside, 'outside');
    symlinkSync(outside, join(artifacts, 'deleted'));

    const inspected = await new NodeRecoveryPlanningArtifactReader({
      artifactRoot: artifacts,
      resolveArtifactPath: artifactRef => (artifactRef === 'deleted' ? '../outside' : artifactRef),
    }).inspectCheckpointArtifacts(checkpoint);

    expect(inspected).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ resourceRef: 'text.txt', state: 'corrupt' }),
        expect.objectContaining({ resourceRef: 'binary.dat', state: 'missing' }),
        expect.objectContaining({ resourceRef: 'deleted.txt', state: 'corrupt' }),
      ]),
    );
    expect(readFileSync(outside, 'utf8')).toBe('outside');
  });

  it('turns an escaping owned resource into a typed source inspection failure', async () => {
    const { root, checkpoint } = fixture();
    const source = new ReadOnlyGitRecoveryPlanningSourceStateReader({
      workspaceRoot: root,
      resolveResourcePath: () => '../outside',
    });

    await expect(
      source.inspectSourceState({ sessionRef: 'session-1', checkpoint }),
    ).resolves.toMatchObject({
      inspectionState: 'failed',
      inspectionFailure: 'read_only_source_inspection_failed',
      resourceDrift: [],
    });
  });
});
