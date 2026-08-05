import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { afterEach, describe, expect, it } from 'vitest';
import { DESIGN_EDITOR_ARTIFACT_ROOT } from './app-adapter.js';
import {
  assertDesignConceptFollowUpContext,
  commitDesignConceptSet,
  DesignConceptIdempotencyConflictError,
  DesignConceptRevisionConflictError,
  emptyDesignConceptSetArtifact,
  fingerprintConceptPlan,
  readDesignConceptSetArtifact,
} from './design-concept-set-store.js';

const roots: string[] = [];
const runId = 'store-test';
const appId = 'agent-runtime-observer';

afterEach(async () => {
  await Promise.all(roots.splice(0).map(root => rm(root, { recursive: true, force: true })));
});

describe('design concept set store', () => {
  it('creates an order-stable opaque SHA-256 plan fingerprint', () => {
    const left = fingerprintConceptPlan({ brief: 'safe', count: 6 });
    const right = fingerprintConceptPlan({ count: 6, brief: 'safe' });

    expect(left).toBe(right);
    expect(left).toMatch(/^[a-f0-9]{64}$/);
    expect(left).not.toContain('safe');
  });

  it('commits once and replays the same normalized plan without a revision bump', async () => {
    const workspaceRoot = await testWorkspace();
    const conceptSet = sampleConceptSet();
    const committed = await commitDesignConceptSet({
      workspaceRoot,
      runId,
      appId,
      expectedRevision: 0,
      idempotencyKey: 'same-command',
      conceptSet,
    });
    const replayed = await commitDesignConceptSet({
      workspaceRoot,
      runId,
      appId,
      expectedRevision: 0,
      idempotencyKey: 'same-command',
      conceptSet,
    });

    expect(committed.status).toBe('committed');
    expect(committed.revision).toBe(1);
    expect(replayed.status).toBe('replayed');
    expect(replayed.revision).toBe(1);
    expect((await readDesignConceptSetArtifact({ workspaceRoot, runId, appId })).sets).toHaveLength(
      1,
    );
  });

  it('rejects stale revisions and conflicting idempotency replays without writing', async () => {
    const workspaceRoot = await testWorkspace();
    await commitDesignConceptSet({
      workspaceRoot,
      runId,
      appId,
      expectedRevision: 0,
      idempotencyKey: 'first',
      conceptSet: sampleConceptSet(),
    });

    await expect(
      commitDesignConceptSet({
        workspaceRoot,
        runId,
        appId,
        expectedRevision: 0,
        idempotencyKey: 'stale',
        conceptSet: { ...sampleConceptSet(), id: 'set-stale' },
      }),
    ).rejects.toBeInstanceOf(DesignConceptRevisionConflictError);
    await expect(
      commitDesignConceptSet({
        workspaceRoot,
        runId,
        appId,
        expectedRevision: 1,
        idempotencyKey: 'first',
        conceptSet: {
          ...sampleConceptSet(),
          id: 'set-conflict',
          generationState: 'failed',
        },
      }),
    ).rejects.toBeInstanceOf(DesignConceptIdempotencyConflictError);

    const artifact = await readDesignConceptSetArtifact({ workspaceRoot, runId, appId });
    expect(artifact.revision).toBe(1);
    expect(artifact.sets).toHaveLength(1);
  });

  it('serializes concurrent commits and preserves both sets', async () => {
    const workspaceRoot = await testWorkspace();
    const results = await Promise.all([
      commitDesignConceptSet({
        workspaceRoot,
        runId,
        appId,
        idempotencyKey: 'concurrent-a',
        conceptSet: sampleConceptSet('set-a'),
      }),
      commitDesignConceptSet({
        workspaceRoot,
        runId,
        appId,
        idempotencyKey: 'concurrent-b',
        conceptSet: sampleConceptSet('set-b'),
      }),
    ]);

    expect(results.map(result => result.revision).sort()).toEqual([1, 2]);
    const artifact = await readDesignConceptSetArtifact({ workspaceRoot, runId, appId });
    expect(artifact.revision).toBe(2);
    expect(artifact.sets.map(set => set.id).sort()).toEqual(['set-a', 'set-b']);
  });

  it('fails closed for an unsupported stored schema', async () => {
    const workspaceRoot = await testWorkspace();
    const path = join(
      workspaceRoot,
      DESIGN_EDITOR_ARTIFACT_ROOT,
      'runs',
      runId,
      'design-concept-sets.json',
    );
    await writeFile(
      path,
      JSON.stringify({
        ...emptyDesignConceptSetArtifact({ appId, runId }),
        schemaVersion: 'design-editor/design-concept-sets/v0',
      }),
    );

    await expect(readDesignConceptSetArtifact({ workspaceRoot, runId, appId })).rejects.toThrow(
      'unsupported design concept artifact schema',
    );
    expect(await readFile(path, 'utf8')).toContain('design-concept-sets/v0');
  });

  it('validates exact parent, direction, and provider image follow-up causality', () => {
    const parent = {
      ...sampleConceptSet('set-parent'),
      idempotencyKey: 'parent-key',
      planFingerprint: 'plan-parent',
      directions: [
        {
          id: 'direction-a',
          family: 'core' as const,
          axes: ['visual-metaphor-chart-grammar' as const],
          hypothesis: 'Distribution first',
          promptIntent: 'Preserve position.',
          feasibility: 'reference-only' as const,
        },
      ],
      imageConcepts: [
        {
          kind: 'image-concept' as const,
          id: 'image-a',
          directionId: 'direction-a',
          title: 'Image A',
          rationale: 'Distribution first',
          altDescription: 'Image A',
          artifactRef: 'image-concepts/image-a.png',
          mimeType: 'image/png' as const,
          width: 1280,
          height: 800,
          aspectRatio: '16:10',
          contentHash: `sha256:${'a'.repeat(64)}`,
          generationPrompt: {
            profileVersion: 'design-editor/image-concept-prompt/v1',
            promptHash: `sha256:${'b'.repeat(64)}` as const,
          },
          origin: {
            kind: 'provider' as const,
            providerId: 'provider',
            modelId: 'model',
            promptProfileVersion: 'design-editor/image-concept-prompt/v1',
          },
          executable: false as const,
          sourceApplyAllowed: false as const,
        },
      ],
      createdAt: '2026-07-27T00:00:00.000Z',
      updatedAt: '2026-07-27T00:00:00.000Z',
    };
    const artifact = {
      ...emptyDesignConceptSetArtifact({ appId, runId }),
      revision: 1,
      sets: [parent],
    };
    const followUp = {
      mode: 'more-from-concept' as const,
      parentConceptSetId: parent.id,
      parentPlanFingerprint: parent.planFingerprint,
      parentArtifactRevision: 1,
      selectedConcept: {
        kind: 'image-concept' as const,
        id: 'image-a',
        title: 'Image A',
        summary: 'Distribution first',
        directionId: 'direction-a',
        imageReference: {
          artifactRef: 'image-concepts/image-a.png',
          contentHash: `sha256:${'a'.repeat(64)}`,
          promptProfileVersion: 'design-editor/image-concept-prompt/v1',
          promptHash: `sha256:${'b'.repeat(64)}` as const,
        },
      },
      selectedDirection: parent.directions[0],
      excludedDirectionIds: ['direction-a'],
    };

    expect(() => assertDesignConceptFollowUpContext(artifact, followUp)).not.toThrow();
    expect(() =>
      assertDesignConceptFollowUpContext(artifact, {
        ...followUp,
        parentArtifactRevision: 2,
      }),
    ).toThrow(/stale design concept follow-up revision/);
    expect(() =>
      assertDesignConceptFollowUpContext(artifact, {
        ...followUp,
        selectedConcept: {
          ...followUp.selectedConcept,
          imageReference: {
            ...followUp.selectedConcept.imageReference,
            contentHash: `sha256:${'c'.repeat(64)}`,
          },
        },
      }),
    ).toThrow(/image reference mismatch/);
    expect(() =>
      assertDesignConceptFollowUpContext(artifact, {
        ...followUp,
        excludedDirectionIds: [],
      }),
    ).toThrow(/excluded directions/);
  });
});

async function testWorkspace() {
  const workspaceRoot = await mkdtemp(join(tmpdir(), 'design-concept-store-'));
  roots.push(workspaceRoot);
  await mkdir(join(workspaceRoot, DESIGN_EDITOR_ARTIFACT_ROOT, 'runs', runId), {
    recursive: true,
  });
  return workspaceRoot;
}

function sampleConceptSet(id = 'set-1') {
  return {
    id,
    requestId: 'request-1',
    brief: null,
    directions: [],
    countPlan: null,
    generationState: 'planned' as const,
    executableVariantIds: [],
    imageConcepts: [],
  };
}
