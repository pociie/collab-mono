import { describe, expect, it } from 'vitest';
import { WorkCheckpoint } from './work-checkpoint.js';
import { WorkHistoryEvent, WorkHistoryInvariantError } from './work-history-event.js';

const digest = (character: string): string => character.repeat(64);

describe('WorkHistoryEvent', () => {
  it('records ordered causal facts and isolates evidence refs', () => {
    const evidenceRefs = ['validation:1'];
    const event = WorkHistoryEvent.record({
      schemaVersion: 'collab-work-history-event/v1',
      eventId: 'event-1',
      eventType: 'checkpoint_created',
      sessionRef: 'session-1',
      sliceRef: 'slice-1',
      runRef: 'run-1',
      sessionSequence: 7,
      recoveryEpoch: 0,
      correlationId: 'correlation-1',
      causationId: 'event-0',
      actorRef: 'agent:coordinator',
      classification: 'internal',
      occurredAt: '2026-08-10T00:00:00.000Z',
      evidenceRefs,
      payloadDigest: digest('a'),
      previousEventDigest: digest('b'),
    });

    evidenceRefs.push('validation:later');
    const snapshot = event.toSnapshot();
    expect(snapshot.evidenceRefs).toEqual(['validation:1']);
    (snapshot.evidenceRefs as string[]).push('validation:mutated');
    expect(event.toSnapshot().evidenceRefs).toEqual(['validation:1']);
  });

  it('rejects invalid ordering and digest material', () => {
    expect(() =>
      WorkHistoryEvent.record({
        schemaVersion: 'collab-work-history-event/v1',
        eventId: 'event-1',
        eventType: 'session_created',
        sessionRef: 'session-1',
        sessionSequence: 0,
        recoveryEpoch: 0,
        correlationId: 'correlation-1',
        causationId: 'root',
        actorRef: 'agent:coordinator',
        classification: 'internal',
        occurredAt: '2026-08-10T00:00:00.000Z',
        evidenceRefs: [],
        payloadDigest: 'not-a-digest',
      }),
    ).toThrow(WorkHistoryInvariantError);
  });
});

describe('WorkCheckpoint', () => {
  it('creates a mutation-isolated recovery anchor', () => {
    const resourceSnapshots = [
      {
        resourceRef: 'source:alpha',
        ownershipClaimRef: 'claim:alpha',
        contentDigest: digest('c'),
        artifactRef: 'object:alpha',
        recovery: 'restorable' as const,
      },
    ];
    const checkpoint = WorkCheckpoint.create({
      checkpointId: 'checkpoint-1',
      checkpointKind: 'validation',
      sessionRef: 'session-1',
      sliceRef: 'slice-1',
      runRef: 'run-1',
      recoveryEpoch: 0,
      canonicalEventOffset: 12,
      sessionSequence: 8,
      sessionRevision: 4,
      projectionRevision: 4,
      stateDigest: digest('d'),
      sourceRevisionRef: 'revision:1',
      resourceSnapshots,
      validationRefs: ['validation:1'],
      decisionRefs: ['decision:1'],
      externalEffectRefs: [],
      continuationRef: 'continuation:1',
      createdAt: '2026-08-10T00:00:00.000Z',
      createdBy: 'agent:coordinator',
    });

    resourceSnapshots[0]!.artifactRef = 'object:mutated';
    const first = checkpoint.toSnapshot();
    expect(first.resourceSnapshots[0]?.artifactRef).toBe('object:alpha');
    (first.resourceSnapshots as unknown as Array<{ artifactRef?: string }>)[0]!.artifactRef =
      'object:again';
    expect(checkpoint.toSnapshot().resourceSnapshots[0]?.artifactRef).toBe('object:alpha');
  });

  it('rejects a restorable resource without immutable artifact material', () => {
    expect(() =>
      WorkCheckpoint.create({
        checkpointId: 'checkpoint-1',
        checkpointKind: 'manual',
        sessionRef: 'session-1',
        sliceRef: 'slice-1',
        runRef: 'run-1',
        recoveryEpoch: 0,
        canonicalEventOffset: 1,
        sessionSequence: 1,
        sessionRevision: 1,
        projectionRevision: 1,
        stateDigest: digest('e'),
        resourceSnapshots: [
          {
            resourceRef: 'source:alpha',
            ownershipClaimRef: 'claim:alpha',
            contentDigest: digest('f'),
            recovery: 'restorable',
          },
        ],
        validationRefs: [],
        decisionRefs: [],
        externalEffectRefs: [],
        continuationRef: 'continuation:1',
        createdAt: '2026-08-10T00:00:00.000Z',
        createdBy: 'agent:coordinator',
      }),
    ).toThrow('restorable resource snapshot requires artifactRef');
  });
});
