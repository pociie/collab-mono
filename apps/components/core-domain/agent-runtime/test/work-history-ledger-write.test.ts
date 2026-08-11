import { rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { FilesystemRuntimeLedgerArtifactStore } from '../adapters/outbound/work-history-ledger/filesystem-runtime-ledger-artifact-store.js';
import { AtomicRuntimeSessionProjection } from '../adapters/outbound/work-history-ledger/atomic-runtime-session-projection.js';
import {
  acceptedPreDispatchCheckpointStateDigest,
  createSqliteWorkHistoryLedger,
  reconciledWorkCheckpointStateDigest,
} from '../adapters/outbound/work-history-ledger/sqlite-work-history-ledger.js';
import {
  validateRuntimeLedgerRecoveryFinalizationCommand,
  type FinalizeRuntimeLedgerRecoveryCommand,
  type RuntimeLedgerMutationIdentity,
} from '../application/ports/outbound/runtime-ledger-session-port.js';
import type { WorkHistoryEventSnapshot } from '../domain/work-history/index.js';
import {
  openDatabase,
  sha256,
  stableJson,
  temporaryLedgerPath,
} from './work-history-ledger-test-helpers.js';

const roots: string[] = [];
const occurredAt = '2026-08-10T01:00:00.000Z';

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

function identity(
  operationId: string,
  expectedSessionRevision: number,
  extra: Partial<RuntimeLedgerMutationIdentity> = {},
): RuntimeLedgerMutationIdentity {
  return {
    operationId,
    requestDigest: sha256(`request:${operationId}`),
    sessionId: 'session-1',
    expectedSessionRevision,
    sliceRef: 'slice:1',
    runId: 'run:1',
    assignmentId: 'assignment:1',
    principalRef: 'principal:1',
    authorityRef: 'authority:1',
    correlationId: 'correlation:1',
    causationId: 'root',
    ...extra,
  };
}

function event(
  eventId: string,
  sessionSequence: number,
  previousEventDigest?: string,
): WorkHistoryEventSnapshot {
  return {
    schemaVersion: 'collab-work-history-event/v1',
    eventId,
    eventType: 'work_progressed',
    sessionRef: 'session-1',
    sliceRef: 'slice:1',
    runRef: 'run:1',
    assignmentRef: 'assignment:1',
    sessionSequence,
    recoveryEpoch: 0,
    correlationId: 'correlation:1',
    causationId: sessionSequence === 1 ? 'root' : `event:${sessionSequence - 1}`,
    actorRef: 'worker:1',
    authorityRef: 'authority:1',
    classification: 'internal',
    occurredAt,
    evidenceRefs: [`evidence:${sessionSequence}`],
    payloadDigest: sha256(`payload:${sessionSequence}`),
    previousEventDigest,
  };
}

function insertCurrentClaim(
  dbPath: string,
  input: {
    readonly claimEventId?: string;
    readonly claimId?: string;
    readonly scopeRef: string;
    readonly createdAt?: string;
  },
): void {
  const db = openDatabase(dbPath);
  db.exec(`PRAGMA foreign_keys = ON`);
  db.prepare(
    `INSERT OR IGNORE INTO composition_revision
       (revision_id, session_id, composition_logical_id, source_composition_id,
        source_digest, snapshot_json, created_at)
     VALUES ('composition-revision:1', 'session-1', 'composition:1', 'composition:1',
             ?, '{}', ?)`,
  ).run(sha256('composition'), occurredAt);
  db.prepare(
    `INSERT OR IGNORE INTO binding_revision
       (revision_id, session_id, binding_logical_id, source_binding_id,
        composition_revision_id, authority_contract_json, output_contract, snapshot_json, created_at)
     VALUES ('binding-revision:1', 'session-1', 'binding:1', 'binding:1',
             'composition-revision:1', '{}', 'output:1', '{}', ?)`,
  ).run(occurredAt);
  db.prepare(
    `INSERT OR IGNORE INTO assignment_revision
       (revision_id, session_id, assignment_logical_id, source_assignment_id,
        binding_revision_id, run_id, worker_ref, output_contract, scope_json, status,
        snapshot_json, created_at)
     VALUES ('assignment-revision:1', 'session-1', 'assignment:1', 'assignment:1',
             'binding-revision:1', 'run:1', 'worker:1', 'output:1', '{}', 'active', '{}', ?)`,
  ).run(occurredAt);
  db.prepare(
    `INSERT INTO ownership_claim_event
       (claim_event_id, session_id, claim_logical_id, source_claim_id,
        assignment_revision_id, scope_kind, scope_ref, mode, transition, snapshot_json, created_at)
     VALUES (?, 'session-1', ?, ?, 'assignment-revision:1', 'path', ?, 'exclusive',
             'acquired', '{}', ?)`,
  ).run(
    input.claimEventId ?? 'claim-event:1',
    input.claimId ?? 'claim:1',
    input.claimId ?? 'claim:1',
    input.scopeRef,
    input.createdAt ?? occurredAt,
  );
  db.close();
}

function releaseCurrentClaim(
  dbPath: string,
  input: { readonly claimEventId: string; readonly claimId: string; readonly scopeRef: string },
): void {
  const db = openDatabase(dbPath);
  db.prepare(
    `INSERT INTO ownership_claim_event
       (claim_event_id, session_id, claim_logical_id, source_claim_id,
        assignment_revision_id, scope_kind, scope_ref, mode, transition, snapshot_json, created_at)
     VALUES (?, 'session-1', ?, ?, 'assignment-revision:1', 'path', ?, 'exclusive',
             'released', '{}', '2026-08-10T01:00:45.000Z')`,
  ).run(input.claimEventId, input.claimId, input.claimId, input.scopeRef);
  db.close();
}

describe('work history ledger writes', () => {
  it('persists typed receipts, converges replays, and rejects operation-id and revision conflicts', async () => {
    const fixture = temporaryLedgerPath();
    roots.push(fixture.root);
    const ledger = createSqliteWorkHistoryLedger({ dbPath: fixture.dbPath, now: () => occurredAt });
    await ledger.initialize();
    const create = {
      ...identity('operation:create', 0),
      activeSliceRef: 'slice:1',
      planRef: 'plan:1',
      readinessRef: 'ready:1',
      occurredAt,
    };

    expect(await ledger.createOrResumeSession(create)).toMatchObject({
      outcome: 'committed',
      durable: true,
      sessionRevision: 1,
    });
    expect(await ledger.createOrResumeSession(create)).toMatchObject({
      outcome: 'idempotent_replay',
      originalOutcome: 'committed',
      sessionRevision: 1,
    });
    expect(
      await ledger.createOrResumeSession({
        ...create,
        requestDigest: sha256('different-request'),
      }),
    ).toMatchObject({ outcome: 'operation_conflict', durable: true });

    expect(
      await ledger.updateSessionRefs({
        ...identity('operation:stale-update', 0),
        planRef: 'plan:2',
        occurredAt,
      }),
    ).toMatchObject({
      outcome: 'revision_conflict',
      durable: true,
      failureCode: 'expected_session_revision_mismatch',
    });
    expect(await ledger.findOperationReceipt('operation:stale-update')).toMatchObject({
      outcome: 'revision_conflict',
      durable: true,
    });
    ledger.close();
  });

  it('converges two connections and keeps bounded-busy outcomes non-durable until retry', async () => {
    const fixture = temporaryLedgerPath();
    roots.push(fixture.root);
    const first = createSqliteWorkHistoryLedger({
      dbPath: fixture.dbPath,
      busyTimeoutMs: 0,
      now: () => occurredAt,
    });
    const second = createSqliteWorkHistoryLedger({
      dbPath: fixture.dbPath,
      busyTimeoutMs: 0,
      now: () => occurredAt,
    });
    await first.initialize();
    await second.initialize();

    const create = {
      ...identity('operation:two-connection-create', 0),
      activeSliceRef: 'slice:1',
      occurredAt,
    };
    expect(await first.createOrResumeSession(create)).toMatchObject({
      outcome: 'committed',
      durable: true,
      sessionRevision: 1,
    });
    expect(await second.createOrResumeSession(create)).toMatchObject({
      outcome: 'idempotent_replay',
      originalOutcome: 'committed',
      sessionRevision: 1,
    });

    expect(
      await first.updateSessionRefs({
        ...identity('operation:two-connection-winner', 1),
        planRef: 'plan:winner',
        occurredAt,
      }),
    ).toMatchObject({ outcome: 'committed', durable: true, sessionRevision: 2 });
    expect(
      await second.updateSessionRefs({
        ...identity('operation:two-connection-loser', 1),
        planRef: 'plan:loser',
        occurredAt,
      }),
    ).toMatchObject({
      outcome: 'revision_conflict',
      durable: true,
      failureCode: 'expected_session_revision_mismatch',
    });

    const blocker = openDatabase(fixture.dbPath);
    blocker.exec('PRAGMA busy_timeout = 0; BEGIN IMMEDIATE');
    const retryCommand = {
      ...identity('operation:retry-after-busy', 2),
      readinessRef: 'readiness:after-busy',
      occurredAt,
    };
    expect(await second.updateSessionRefs(retryCommand)).toMatchObject({
      outcome: 'busy',
      durable: false,
    });
    blocker.exec('ROLLBACK');
    blocker.close();
    expect(await first.findOperationReceipt(retryCommand.operationId)).toBeNull();
    expect(await second.updateSessionRefs(retryCommand)).toMatchObject({
      outcome: 'committed',
      durable: true,
      sessionRevision: 3,
    });

    first.close();
    second.close();
  });

  it('enforces session-local ordering and digest chaining for append-only events', async () => {
    const fixture = temporaryLedgerPath();
    roots.push(fixture.root);
    const ledger = createSqliteWorkHistoryLedger({ dbPath: fixture.dbPath, now: () => occurredAt });
    await ledger.initialize();
    await ledger.createOrResumeSession({
      ...identity('operation:create', 0),
      activeSliceRef: 'slice:1',
      occurredAt,
    });

    const first = event('event:1', 1);
    expect(
      await ledger.appendEvent({ ...identity('operation:event:1', 1), event: first }),
    ).toMatchObject({ outcome: 'committed', eventOffset: 1, sessionRevision: 2 });
    const firstDigest = sha256(stableJson(first));
    const second = event('event:2', 2, firstDigest);
    expect(
      await ledger.appendEvent({ ...identity('operation:event:2', 2), event: second }),
    ).toMatchObject({ outcome: 'committed', eventOffset: 2, sessionRevision: 3 });

    expect(
      await ledger.appendEvent({
        ...identity('operation:event:out-of-order', 3),
        event: event('event:4', 4, sha256('wrong-chain')),
      }),
    ).toMatchObject({
      outcome: 'rejected',
      durable: true,
      failureCode: 'event_order_or_chain_mismatch',
    });
    expect(await ledger.readProjectionSnapshot('session-1')).toMatchObject({
      sessionRevision: 3,
      lastEventOffset: 2,
      events: [first, second],
    });
    ledger.close();
  });

  it('accepts only digest-matched immutable artifacts in recoverable checkpoints', async () => {
    const fixture = temporaryLedgerPath();
    roots.push(fixture.root);
    let swapArtifactAfterCheckpointRow: string | undefined;
    const ledger = createSqliteWorkHistoryLedger({
      dbPath: fixture.dbPath,
      now: () => occurredAt,
      failpoint: point => {
        if (point === 'checkpoint:after_row' && swapArtifactAfterCheckpointRow) {
          writeFileSync(swapArtifactAfterCheckpointRow, 'changed after preflight');
        }
      },
    });
    const artifacts = new FilesystemRuntimeLedgerArtifactStore(fixture.memoryRoot);
    await ledger.initialize();
    await ledger.createOrResumeSession({
      ...identity('operation:create', 0),
      activeSliceRef: 'slice:1',
      occurredAt,
    });
    insertCurrentClaim(fixture.dbPath, { scopeRef: 'src/file.ts' });
    const first = event('event:1', 1);
    await ledger.appendEvent({ ...identity('operation:event:1', 1), event: first });
    const generationIds = ['checkpoint-generation-1', 'checkpoint-generation-2'];
    const projection = new AtomicRuntimeSessionProjection({
      memoryRoot: fixture.memoryRoot,
      ledger,
      generationId: () => generationIds.shift() ?? 'unexpected-generation',
    });
    await projection.rebuild('session-1');

    const artifactBytes = new TextEncoder().encode('owned file snapshot\n');
    const stored = await artifacts.store({
      bytes: artifactBytes,
      mediaType: 'text/plain',
      classification: 'internal',
      safety: {
        valueSafe: true,
        containsSecret: false,
        containsPrivateReasoning: false,
        containsRawToolOutput: false,
      },
      createdAt: occurredAt,
    });
    expect(stored).toMatchObject({ outcome: 'stored', contentDigest: sha256(artifactBytes) });

    const checkpointWithoutDigest = {
      checkpointId: 'checkpoint:1',
      checkpointKind: 'manual' as const,
      sessionRef: 'session-1',
      sliceRef: 'slice:1',
      runRef: 'run:1',
      recoveryEpoch: 0,
      canonicalEventOffset: 1,
      sessionSequence: 1,
      sessionRevision: 2,
      projectionRevision: 2,
      resourceSnapshots: [
        {
          resourceRef: 'src/file.ts',
          ownershipClaimRef: 'claim:1',
          contentDigest: sha256(artifactBytes),
          artifactRef: stored.artifactRef,
          recovery: 'restorable' as const,
        },
      ],
      validationRefs: ['validation:1'],
      decisionRefs: ['decision:1'],
      externalEffectRefs: [],
      continuationRef: 'continuation:1',
      createdAt: occurredAt,
      createdBy: 'worker:1',
    };
    const checkpoint = {
      ...checkpointWithoutDigest,
      stateDigest: reconciledWorkCheckpointStateDigest(checkpointWithoutDigest),
    };
    const unknownClaimCheckpointWithoutDigest = {
      ...checkpointWithoutDigest,
      checkpointId: 'checkpoint:unknown-claim',
      resourceSnapshots: checkpointWithoutDigest.resourceSnapshots.map(resource => ({
        ...resource,
        ownershipClaimRef: 'claim:missing',
      })),
    };
    const unknownClaimCommand = {
      ...identity('operation:checkpoint:unknown-claim', 2),
      checkpoint: {
        ...unknownClaimCheckpointWithoutDigest,
        stateDigest: reconciledWorkCheckpointStateDigest(unknownClaimCheckpointWithoutDigest),
      },
    };
    expect(await ledger.appendCheckpoint(unknownClaimCommand)).toMatchObject({
      outcome: 'rejected',
      failureCode: 'checkpoint_selected_claim_ref_missing_or_inactive',
    });
    expect(await ledger.appendCheckpoint(unknownClaimCommand)).toMatchObject({
      outcome: 'idempotent_replay',
      originalOutcome: 'rejected',
      failureCode: 'checkpoint_selected_claim_ref_missing_or_inactive',
    });
    swapArtifactAfterCheckpointRow = join(
      fixture.memoryRoot,
      'objects',
      'sha256',
      sha256(artifactBytes),
    );
    expect(
      await ledger.appendCheckpoint({
        ...identity('operation:checkpoint:1', 2),
        checkpoint,
      }),
    ).toMatchObject({
      outcome: 'failed',
      failureCode: 'checkpoint_artifact_changed_inside_transaction',
    });
    writeFileSync(swapArtifactAfterCheckpointRow, artifactBytes);
    swapArtifactAfterCheckpointRow = undefined;
    expect(
      await ledger.appendCheckpoint({
        ...identity('operation:checkpoint:1', 2),
        checkpoint,
      }),
    ).toMatchObject({
      outcome: 'committed',
      sessionRevision: 3,
      refs: { checkpointId: 'checkpoint:1' },
    });
    expect(await ledger.readProjectionSnapshot('session-1')).toMatchObject({
      checkpoints: [checkpoint],
    });
    rmSync(
      join(fixture.memoryRoot, 'sessions', 'session-1', 'generations', 'checkpoint-generation-1'),
      { recursive: true, force: true },
    );
    await projection.rebuild('session-1');

    const missingCheckpointWithoutDigest = {
      ...checkpointWithoutDigest,
      checkpointId: 'checkpoint:missing',
      sessionRevision: 3,
      projectionRevision: 3,
      resourceSnapshots: [
        {
          ...checkpoint.resourceSnapshots[0],
          contentDigest: sha256('missing'),
          artifactRef: `sha256:${sha256('missing')}`,
        },
      ],
    };
    expect(
      await ledger.appendCheckpoint({
        ...identity('operation:checkpoint:missing', 3),
        checkpoint: {
          ...missingCheckpointWithoutDigest,
          stateDigest: reconciledWorkCheckpointStateDigest(missingCheckpointWithoutDigest),
        },
      }),
    ).toMatchObject({
      outcome: 'rejected',
      failureCode: 'checkpoint_artifact_missing_or_corrupt',
    });

    expect(
      await artifacts.store({
        bytes: new TextEncoder().encode('not retained'),
        mediaType: 'text/plain',
        classification: 'internal',
        safety: {
          valueSafe: true,
          containsSecret: true,
          containsPrivateReasoning: false,
          containsRawToolOutput: false,
        } as never,
        createdAt: occurredAt,
      }),
    ).toEqual({ outcome: 'rejected', failureCode: 'unsafe_payload_attestation' });
    ledger.close();
  });

  it('requires checkpoint claims to cover ordinary snapshots and restorable recovery anchors', async () => {
    const fixture = temporaryLedgerPath('collab-ledger-checkpoint-claim-containment-');
    roots.push(fixture.root);
    const ledger = createSqliteWorkHistoryLedger({ dbPath: fixture.dbPath, now: () => occurredAt });
    const artifacts = new FilesystemRuntimeLedgerArtifactStore(fixture.memoryRoot);
    await ledger.initialize();
    await ledger.createOrResumeSession({
      ...identity('operation:create', 0),
      activeSliceRef: 'slice:1',
      occurredAt,
    });
    insertCurrentClaim(fixture.dbPath, { scopeRef: 'src/file.ts' });
    await ledger.appendEvent({
      ...identity('operation:event:1', 1),
      event: event('event:1', 1),
    });
    const projection = new AtomicRuntimeSessionProjection({
      memoryRoot: fixture.memoryRoot,
      ledger,
      generationId: () => 'checkpoint-claim-containment-generation',
    });
    await projection.rebuild('session-1');

    const artifactBytes = new TextEncoder().encode('restorable recovery anchor\n');
    const stored = await artifacts.store({
      bytes: artifactBytes,
      mediaType: 'text/plain',
      classification: 'internal',
      safety: {
        valueSafe: true,
        containsSecret: false,
        containsPrivateReasoning: false,
        containsRawToolOutput: false,
      },
      createdAt: occurredAt,
    });
    expect(stored).toMatchObject({ outcome: 'stored', contentDigest: sha256(artifactBytes) });

    const checkpointBase = {
      checkpointKind: 'manual' as const,
      sessionRef: 'session-1',
      sliceRef: 'slice:1',
      runRef: 'run:1',
      recoveryEpoch: 0,
      canonicalEventOffset: 1,
      sessionSequence: 1,
      sessionRevision: 2,
      projectionRevision: 2,
      validationRefs: ['validation:claim-containment'],
      decisionRefs: ['decision:claim-containment'],
      externalEffectRefs: [],
      continuationRef: 'continuation:claim-containment',
      createdAt: occurredAt,
      createdBy: 'worker:1',
    };
    const ordinaryReverseContainment = {
      ...checkpointBase,
      checkpointId: 'checkpoint:narrow-claim-broad-resource',
      resourceSnapshots: [
        {
          resourceRef: 'src',
          ownershipClaimRef: 'claim:1',
          contentDigest: sha256('ordinary snapshot'),
          recovery: 'reference_only' as const,
        },
      ],
    };
    const ordinaryCommand = {
      ...identity('operation:checkpoint:narrow-claim-broad-resource', 2),
      checkpoint: {
        ...ordinaryReverseContainment,
        stateDigest: reconciledWorkCheckpointStateDigest(ordinaryReverseContainment),
      },
    };
    expect(await ledger.appendCheckpoint(ordinaryCommand)).toMatchObject({
      outcome: 'rejected',
      failureCode: 'checkpoint_resource_claim_not_active',
    });
    expect(await ledger.appendCheckpoint(ordinaryCommand)).toMatchObject({
      outcome: 'idempotent_replay',
      originalOutcome: 'rejected',
      failureCode: 'checkpoint_resource_claim_not_active',
    });

    const restorableReverseContainment = {
      ...checkpointBase,
      checkpointId: 'checkpoint:narrow-claim-broad-recovery-anchor',
      resourceSnapshots: [
        {
          resourceRef: 'src',
          ownershipClaimRef: 'claim:1',
          contentDigest: sha256(artifactBytes),
          artifactRef: stored.artifactRef,
          recovery: 'restorable' as const,
        },
      ],
    };
    const restorableCommand = {
      ...identity('operation:checkpoint:narrow-claim-broad-recovery-anchor', 2),
      checkpoint: {
        ...restorableReverseContainment,
        stateDigest: reconciledWorkCheckpointStateDigest(restorableReverseContainment),
      },
    };
    expect(await ledger.appendCheckpoint(restorableCommand)).toMatchObject({
      outcome: 'rejected',
      failureCode: 'checkpoint_resource_claim_not_active',
    });
    expect(await ledger.appendCheckpoint(restorableCommand)).toMatchObject({
      outcome: 'idempotent_replay',
      originalOutcome: 'rejected',
      failureCode: 'checkpoint_resource_claim_not_active',
    });

    const rejectedState = openDatabase(fixture.dbPath);
    expect(
      rejectedState
        .prepare(
          `SELECT
             (SELECT COUNT(*) FROM work_checkpoint) AS checkpoints,
             (SELECT COUNT(*) FROM work_checkpoint_resource) AS resources,
             (SELECT COUNT(*) FROM operation_receipt
               WHERE operation_id IN (
                 'operation:checkpoint:narrow-claim-broad-resource',
                 'operation:checkpoint:narrow-claim-broad-recovery-anchor'
               )) AS receipts,
             (SELECT revision FROM runtime_ledger_session WHERE session_id = 'session-1') AS revision,
             (SELECT state FROM projection_cursor WHERE session_id = 'session-1') AS projection_state`,
        )
        .get(),
    ).toEqual({
      checkpoints: 0,
      resources: 0,
      receipts: 2,
      revision: 2,
      projection_state: 'fresh',
    });
    rejectedState.close();

    releaseCurrentClaim(fixture.dbPath, {
      claimEventId: 'claim-event:1:released',
      claimId: 'claim:1',
      scopeRef: 'src/file.ts',
    });
    insertCurrentClaim(fixture.dbPath, {
      claimEventId: 'claim-event:broader',
      claimId: 'claim:broader',
      scopeRef: 'src',
      createdAt: '2026-08-10T01:01:00.000Z',
    });
    const validContainment = {
      ...checkpointBase,
      checkpointId: 'checkpoint:equal-and-broader-claims',
      resourceSnapshots: [
        {
          resourceRef: 'src',
          ownershipClaimRef: 'claim:broader',
          contentDigest: sha256('equal scope'),
          recovery: 'reference_only' as const,
        },
        {
          resourceRef: 'src/file.ts',
          ownershipClaimRef: 'claim:broader',
          contentDigest: sha256(artifactBytes),
          artifactRef: stored.artifactRef,
          recovery: 'restorable' as const,
        },
      ],
    };
    const validCommand = {
      ...identity('operation:checkpoint:equal-and-broader-claims', 2),
      checkpoint: {
        ...validContainment,
        stateDigest: reconciledWorkCheckpointStateDigest(validContainment),
      },
    };
    expect(await ledger.appendCheckpoint(validCommand)).toMatchObject({
      outcome: 'committed',
      sessionRevision: 3,
    });
    expect(await ledger.appendCheckpoint(validCommand)).toMatchObject({
      outcome: 'idempotent_replay',
      originalOutcome: 'committed',
    });
    ledger.close();
  });

  it('reconciles generic checkpoints with the event chain and rolls back every checkpoint stage', async () => {
    const fixture = temporaryLedgerPath('collab-ledger-checkpoint-atomicity-');
    roots.push(fixture.root);
    let failAt: string | undefined;
    const ledger = createSqliteWorkHistoryLedger({
      dbPath: fixture.dbPath,
      now: () => occurredAt,
      failpoint: point => {
        if (point === failAt) throw new Error('injected_checkpoint_rollback');
      },
    });
    await ledger.initialize();
    await ledger.createOrResumeSession({
      ...identity('operation:create', 0),
      activeSliceRef: 'slice:1',
      occurredAt,
    });
    insertCurrentClaim(fixture.dbPath, { scopeRef: 'src/reference-only.ts' });
    await ledger.appendEvent({
      ...identity('operation:event:1', 1),
      event: event('event:1', 1),
    });
    const checkpointWithoutDigest = {
      checkpointId: 'checkpoint:atomic',
      checkpointKind: 'manual' as const,
      sessionRef: 'session-1',
      sliceRef: 'slice:1',
      runRef: 'run:1',
      recoveryEpoch: 0,
      canonicalEventOffset: 1,
      sessionSequence: 1,
      sessionRevision: 2,
      projectionRevision: 2,
      resourceSnapshots: [
        {
          resourceRef: 'src/reference-only.ts',
          ownershipClaimRef: 'claim:1',
          contentDigest: sha256('reference-only'),
          recovery: 'reference_only' as const,
        },
      ],
      validationRefs: ['validation:1'],
      decisionRefs: ['decision:1'],
      externalEffectRefs: [],
      continuationRef: 'continuation:1',
      createdAt: occurredAt,
      createdBy: 'worker:1',
    };
    const command = {
      ...identity('operation:checkpoint:atomic', 2),
      checkpoint: {
        ...checkpointWithoutDigest,
        stateDigest: reconciledWorkCheckpointStateDigest(checkpointWithoutDigest),
      },
    };

    expect(
      await ledger.appendCheckpoint({
        ...command,
        operationId: 'operation:checkpoint:stale-projection',
        requestDigest: sha256('request:checkpoint:stale-projection'),
      }),
    ).toMatchObject({
      outcome: 'rejected',
      failureCode: 'checkpoint_position_or_projection_mismatch',
    });
    const projection = new AtomicRuntimeSessionProjection({
      memoryRoot: fixture.memoryRoot,
      ledger,
      generationId: () => 'checkpoint-atomic-generation',
    });
    await projection.rebuild('session-1');
    insertCurrentClaim(fixture.dbPath, {
      claimEventId: 'claim-event:overlap',
      claimId: 'claim:overlap',
      scopeRef: 'src',
      createdAt: '2026-08-10T01:00:30.000Z',
    });
    const overlappingClaimCommand = {
      ...command,
      operationId: 'operation:checkpoint:active-overlap',
      requestDigest: sha256('request:checkpoint:active-overlap'),
    };
    expect(await ledger.appendCheckpoint(overlappingClaimCommand)).toMatchObject({
      outcome: 'rejected',
      failureCode: 'checkpoint_active_claim_overlap',
    });
    expect(await ledger.appendCheckpoint(overlappingClaimCommand)).toMatchObject({
      outcome: 'idempotent_replay',
      originalOutcome: 'rejected',
      failureCode: 'checkpoint_active_claim_overlap',
    });
    releaseCurrentClaim(fixture.dbPath, {
      claimEventId: 'claim-event:overlap:released',
      claimId: 'claim:overlap',
      scopeRef: 'src',
    });
    for (const pointToFail of [
      'checkpoint:after_row',
      'checkpoint:after_resources',
      'checkpoint:after_session_revision',
      'checkpoint:after_projection_stale',
      'operation:before_commit',
    ]) {
      failAt = pointToFail;
      expect(await ledger.appendCheckpoint(command)).toMatchObject({
        outcome: 'failed',
        failureCode: 'injected_checkpoint_rollback',
      });
      const db = openDatabase(fixture.dbPath);
      expect(
        db
          .prepare(
            `SELECT
               (SELECT COUNT(*) FROM work_checkpoint) AS checkpoints,
               (SELECT COUNT(*) FROM work_checkpoint_resource) AS resources,
               (SELECT COUNT(*) FROM operation_receipt WHERE operation_id = 'operation:checkpoint:atomic') AS receipts,
               (SELECT revision FROM runtime_ledger_session WHERE session_id = 'session-1') AS revision,
               (SELECT state FROM projection_cursor WHERE session_id = 'session-1') AS projection_state`,
          )
          .get(),
      ).toEqual({
        checkpoints: 0,
        resources: 0,
        receipts: 0,
        revision: 2,
        projection_state: 'fresh',
      });
      db.close();
    }
    failAt = undefined;
    expect(
      await ledger.appendCheckpoint({
        ...command,
        operationId: 'operation:checkpoint:forged-digest',
        requestDigest: sha256('request:checkpoint:forged-digest'),
        checkpoint: { ...command.checkpoint, stateDigest: '0'.repeat(64) },
      }),
    ).toMatchObject({ outcome: 'rejected', failureCode: 'checkpoint_state_digest_mismatch' });
    expect(await ledger.appendCheckpoint(command)).toMatchObject({
      outcome: 'committed',
      sessionRevision: 3,
    });
    ledger.close();
  });

  it('returns outcome_unknown after an injected post-commit interruption and converges through lookup', async () => {
    const fixture = temporaryLedgerPath();
    roots.push(fixture.root);
    let interrupt = true;
    const ledger = createSqliteWorkHistoryLedger({
      dbPath: fixture.dbPath,
      now: () => occurredAt,
      failpoint: point => {
        if (point === 'operation:after_commit' && interrupt) {
          interrupt = false;
          throw new Error('simulated_process_interruption');
        }
      },
    });
    await ledger.initialize();
    const command = {
      ...identity('operation:create', 0),
      activeSliceRef: 'slice:1',
      occurredAt,
    };
    expect(await ledger.createOrResumeSession(command)).toMatchObject({
      outcome: 'outcome_unknown',
      durable: false,
    });
    expect(await ledger.findOperationReceipt(command.operationId)).toMatchObject({
      outcome: 'committed',
      durable: true,
      sessionRevision: 1,
    });
    expect(await ledger.createOrResumeSession(command)).toMatchObject({
      outcome: 'idempotent_replay',
      originalOutcome: 'committed',
    });
    ledger.close();
  });

  it('commits the accepted pre-dispatch event, reconciled checkpoint, fact set, and receipt atomically', async () => {
    const fixture = temporaryLedgerPath('collab-ledger-pre-dispatch-');
    roots.push(fixture.root);
    let failAcceptedCommitAt: string | undefined;
    const ledger = createSqliteWorkHistoryLedger({
      dbPath: fixture.dbPath,
      now: () => occurredAt,
      failpoint: point => {
        if (point === failAcceptedCommitAt) {
          throw new Error('injected_pre_dispatch_rollback');
        }
      },
    });
    await ledger.initialize();
    await ledger.createOrResumeSession({
      ...identity('operation:create', 0),
      activeSliceRef: 'slice:1',
      occurredAt,
    });
    const projection = new AtomicRuntimeSessionProjection({
      memoryRoot: fixture.memoryRoot,
      ledger,
      generationId: () => 'generation-pre-dispatch',
    });
    expect(await projection.rebuild('session-1')).toMatchObject({ state: 'fresh' });

    const db = openDatabase(fixture.dbPath);
    db.exec(
      `INSERT INTO composition_revision
         (revision_id, session_id, composition_logical_id, source_composition_id,
          source_digest, snapshot_json, created_at)
       VALUES ('composition-revision:1', 'session-1', 'composition:1', 'composition:1',
               '${sha256('composition')}', '{}', '${occurredAt}');
       INSERT INTO binding_revision
         (revision_id, session_id, binding_logical_id, source_binding_id,
          composition_revision_id, authority_contract_json, output_contract, snapshot_json, created_at)
       VALUES ('binding-revision:1', 'session-1', 'binding:1', 'binding:1',
               'composition-revision:1', '{}', 'output:1', '{}', '${occurredAt}');
       INSERT INTO assignment_revision
         (revision_id, session_id, assignment_logical_id, source_assignment_id,
          binding_revision_id, run_id, worker_ref, output_contract, scope_json, status,
          snapshot_json, created_at)
       VALUES ('assignment-revision:1', 'session-1', 'assignment:1', 'assignment:1',
               'binding-revision:1', 'run:1', 'worker:1', 'output:1', '{}', 'active',
               '{}', '${occurredAt}');
       INSERT INTO ownership_claim_event
         (claim_event_id, session_id, claim_logical_id, source_claim_id,
          assignment_revision_id, scope_kind, scope_ref, mode, transition, snapshot_json, created_at)
       VALUES ('claim-event:1', 'session-1', 'claim:1', 'claim:1', 'assignment-revision:1',
               'path', 'src/file.ts', 'exclusive', 'acquired', '{}', '${occurredAt}');`,
    );
    db.close();

    const facts = {
      candidateEnvelopeRef: 'envelope:candidate',
      effectiveEnvelopeRef: 'envelope:effective',
      ownerDecisionRefs: ['decision:owner'],
      compositionRevisionRef: 'composition-revision:1',
      bindingRevisionRefs: ['binding-revision:1'],
      assignmentRevisionRefs: ['assignment-revision:1'],
      ownershipClaimEventRefs: ['claim-event:1'],
      evidenceRequirementRefs: ['evidence-requirement:1'],
      humanGateRefs: [],
      requestedEffectRefs: ['effect:read'],
      allowedEffectRefs: ['effect:read'],
      degradedOutcomeRefs: [],
      unresolvedOutcomeRefs: [],
    };
    const checkpointWithoutDigest = {
      checkpointId: 'checkpoint:pre-dispatch',
      checkpointKind: 'activation' as const,
      sessionRef: 'session-1',
      sliceRef: 'slice:1',
      runRef: 'run:1',
      recoveryEpoch: 0,
      canonicalEventOffset: 1,
      sessionSequence: 1,
      sessionRevision: 1,
      projectionRevision: 1,
      resourceSnapshots: [
        {
          resourceRef: 'src/file.ts',
          ownershipClaimRef: 'claim:1',
          contentDigest: sha256('owned-current-state'),
          recovery: 'reference_only' as const,
        },
      ],
      validationRefs: ['validation:pre-dispatch'],
      decisionRefs: ['decision:owner'],
      externalEffectRefs: ['effect:read'],
      continuationRef: 'continuation:dispatch',
      createdAt: occurredAt,
      createdBy: 'worker:1',
    };
    const stateDigest = acceptedPreDispatchCheckpointStateDigest({
      checkpoint: checkpointWithoutDigest,
      activeSliceRef: 'slice:1',
      facts,
    });
    const command = {
      ...identity('operation:pre-dispatch', 1),
      checkpoint: { ...checkpointWithoutDigest, stateDigest },
      checkpointEvent: {
        ...event('event:pre-dispatch', 1),
        eventType: 'pre_dispatch_checkpoint_accepted',
        payloadDigest: stateDigest,
      },
      facts,
    };
    for (const pointToFail of [
      'pre_dispatch:after_event',
      'pre_dispatch:after_checkpoint',
      'pre_dispatch:after_facts',
      'pre_dispatch:after_session_revision',
      'pre_dispatch:after_projection_stale',
      'operation:before_commit',
    ]) {
      failAcceptedCommitAt = pointToFail;
      expect(await ledger.commitAcceptedPreDispatchCheckpoint(command)).toMatchObject({
        outcome: 'failed',
        durable: false,
        failureCode: 'injected_pre_dispatch_rollback',
      });
      const rolledBack = openDatabase(fixture.dbPath);
      expect(
        rolledBack
          .prepare(
            `SELECT
               (SELECT COUNT(*) FROM work_history_event) AS events,
               (SELECT COUNT(*) FROM work_checkpoint) AS checkpoints,
               (SELECT COUNT(*) FROM pre_dispatch_checkpoint_fact) AS facts,
               (SELECT COUNT(*) FROM operation_receipt WHERE operation_id = 'operation:pre-dispatch') AS receipts,
               (SELECT revision FROM runtime_ledger_session WHERE session_id = 'session-1') AS revision,
               (SELECT state FROM projection_cursor WHERE session_id = 'session-1') AS projection_state`,
          )
          .get(),
      ).toEqual({
        events: 0,
        checkpoints: 0,
        facts: 0,
        receipts: 0,
        revision: 1,
        projection_state: 'fresh',
      });
      rolledBack.close();
    }
    failAcceptedCommitAt = undefined;
    expect(await ledger.commitAcceptedPreDispatchCheckpoint(command)).toMatchObject({
      outcome: 'committed',
      sessionRevision: 2,
      eventOffset: 1,
      refs: {
        checkpointId: 'checkpoint:pre-dispatch',
        checkpointEventId: 'event:pre-dispatch',
      },
    });
    expect(await ledger.commitAcceptedPreDispatchCheckpoint(command)).toMatchObject({
      outcome: 'idempotent_replay',
      originalOutcome: 'committed',
    });
    const verified = openDatabase(fixture.dbPath);
    expect(verified.prepare(`SELECT COUNT(*) AS count FROM work_checkpoint`).get()).toEqual({
      count: 1,
    });
    expect(
      verified.prepare(`SELECT checkpoint_event_id FROM pre_dispatch_checkpoint_fact`).get(),
    ).toEqual({ checkpoint_event_id: 'event:pre-dispatch' });
    expect(verified.prepare(`SELECT revision FROM runtime_ledger_session`).get()).toEqual({
      revision: 2,
    });
    expect(verified.prepare(`SELECT state FROM projection_cursor`).get()).toEqual({
      state: 'stale',
    });
    verified.close();

    expect(
      await ledger.commitAcceptedPreDispatchCheckpoint({
        ...command,
        operationId: 'operation:pre-dispatch-missing-claims',
        requestDigest: sha256('request:pre-dispatch-missing-claims'),
        expectedSessionRevision: 2,
        facts: { ...facts, ownershipClaimEventRefs: [] },
      }),
    ).toMatchObject({
      outcome: 'rejected',
      failureCode: 'pre_dispatch_required_fact_set_is_empty',
    });

    rmSync(
      join(fixture.memoryRoot, 'sessions', 'session-1', 'generations', 'generation-pre-dispatch'),
      { recursive: true, force: true },
    );
    const nextProjection = new AtomicRuntimeSessionProjection({
      memoryRoot: fixture.memoryRoot,
      ledger,
      generationId: () => 'generation-pre-dispatch-2',
    });
    await nextProjection.rebuild('session-1');
    const reverseContainmentCheckpointWithoutDigest = {
      ...checkpointWithoutDigest,
      checkpointId: 'checkpoint:pre-dispatch-narrow-claim-broad-resource',
      canonicalEventOffset: 2,
      sessionSequence: 2,
      sessionRevision: 2,
      projectionRevision: 2,
      resourceSnapshots: checkpointWithoutDigest.resourceSnapshots.map(resource => ({
        ...resource,
        resourceRef: 'src',
      })),
    };
    const reverseContainmentStateDigest = acceptedPreDispatchCheckpointStateDigest({
      checkpoint: reverseContainmentCheckpointWithoutDigest,
      activeSliceRef: 'slice:1',
      facts,
    });
    const reverseContainmentCommand = {
      ...identity('operation:pre-dispatch-narrow-claim-broad-resource', 2),
      checkpoint: {
        ...reverseContainmentCheckpointWithoutDigest,
        stateDigest: reverseContainmentStateDigest,
      },
      checkpointEvent: {
        ...event(
          'event:pre-dispatch-narrow-claim-broad-resource',
          2,
          sha256(stableJson(command.checkpointEvent)),
        ),
        eventType: 'pre_dispatch_checkpoint_accepted' as const,
        causationId: 'root',
        payloadDigest: reverseContainmentStateDigest,
      },
      facts,
    };
    expect(
      await ledger.commitAcceptedPreDispatchCheckpoint(reverseContainmentCommand),
    ).toMatchObject({
      outcome: 'rejected',
      failureCode: 'pre_dispatch_resource_claim_not_active',
    });
    expect(
      await ledger.commitAcceptedPreDispatchCheckpoint(reverseContainmentCommand),
    ).toMatchObject({
      outcome: 'idempotent_replay',
      originalOutcome: 'rejected',
      failureCode: 'pre_dispatch_resource_claim_not_active',
    });
    const reverseContainmentState = openDatabase(fixture.dbPath);
    expect(
      reverseContainmentState
        .prepare(
          `SELECT
             (SELECT COUNT(*) FROM work_history_event) AS events,
             (SELECT COUNT(*) FROM work_checkpoint) AS checkpoints,
             (SELECT COUNT(*) FROM pre_dispatch_checkpoint_fact) AS facts,
             (SELECT COUNT(*) FROM operation_receipt
               WHERE operation_id = 'operation:pre-dispatch-narrow-claim-broad-resource') AS receipts,
             (SELECT revision FROM runtime_ledger_session WHERE session_id = 'session-1') AS revision,
             (SELECT state FROM projection_cursor WHERE session_id = 'session-1') AS projection_state`,
        )
        .get(),
    ).toEqual({
      events: 1,
      checkpoints: 1,
      facts: 1,
      receipts: 1,
      revision: 2,
      projection_state: 'fresh',
    });
    reverseContainmentState.close();
    const invalidCheckpoint = {
      ...checkpointWithoutDigest,
      checkpointId: 'checkpoint:pre-dispatch-invalid-state',
      canonicalEventOffset: 2,
      sessionSequence: 2,
      sessionRevision: 2,
      projectionRevision: 2,
      stateDigest: '0'.repeat(64),
    };
    expect(
      await ledger.commitAcceptedPreDispatchCheckpoint({
        ...identity('operation:pre-dispatch-invalid-state', 2),
        checkpoint: invalidCheckpoint,
        checkpointEvent: {
          ...event(
            'event:pre-dispatch-invalid-state',
            2,
            sha256(stableJson(command.checkpointEvent)),
          ),
          eventType: 'pre_dispatch_checkpoint_accepted',
          causationId: 'root',
          payloadDigest: invalidCheckpoint.stateDigest,
        },
        facts,
      }),
    ).toMatchObject({
      outcome: 'rejected',
      failureCode: 'pre_dispatch_state_digest_mismatch',
    });

    const missingClaimFacts = {
      ...facts,
      ownershipClaimEventRefs: ['claim-event:missing'],
    };
    const missingClaimStateDigest = acceptedPreDispatchCheckpointStateDigest({
      checkpoint: {
        ...checkpointWithoutDigest,
        checkpointId: 'checkpoint:pre-dispatch-missing-claim-ref',
        canonicalEventOffset: 2,
        sessionSequence: 2,
        sessionRevision: 2,
        projectionRevision: 2,
      },
      activeSliceRef: 'slice:1',
      facts: missingClaimFacts,
    });
    const missingClaimCommand = {
      ...identity('operation:pre-dispatch-missing-claim-ref', 2),
      checkpoint: {
        ...checkpointWithoutDigest,
        checkpointId: 'checkpoint:pre-dispatch-missing-claim-ref',
        canonicalEventOffset: 2,
        sessionSequence: 2,
        sessionRevision: 2,
        projectionRevision: 2,
        stateDigest: missingClaimStateDigest,
      },
      checkpointEvent: {
        ...event(
          'event:pre-dispatch-missing-claim-ref',
          2,
          sha256(stableJson(command.checkpointEvent)),
        ),
        eventType: 'pre_dispatch_checkpoint_accepted',
        causationId: 'root' as const,
        payloadDigest: missingClaimStateDigest,
      },
      facts: missingClaimFacts,
    };
    expect(await ledger.commitAcceptedPreDispatchCheckpoint(missingClaimCommand)).toMatchObject({
      outcome: 'rejected',
      failureCode: 'pre_dispatch_selected_claim_ref_missing_or_inactive',
    });
    expect(await ledger.commitAcceptedPreDispatchCheckpoint(missingClaimCommand)).toMatchObject({
      outcome: 'idempotent_replay',
      originalOutcome: 'rejected',
      failureCode: 'pre_dispatch_selected_claim_ref_missing_or_inactive',
    });

    insertCurrentClaim(fixture.dbPath, {
      claimEventId: 'claim-event:omitted',
      claimId: 'claim:omitted',
      scopeRef: 'src/other.ts',
      createdAt: '2026-08-10T01:00:30.000Z',
    });
    const omittedClaimCheckpointWithoutDigest = {
      ...checkpointWithoutDigest,
      checkpointId: 'checkpoint:pre-dispatch-omitted-claim',
      canonicalEventOffset: 2,
      sessionSequence: 2,
      sessionRevision: 2,
      projectionRevision: 2,
      resourceSnapshots: checkpointWithoutDigest.resourceSnapshots.map(resource => ({
        ...resource,
        resourceRef: 'src',
      })),
    };
    const omittedClaimStateDigest = acceptedPreDispatchCheckpointStateDigest({
      checkpoint: omittedClaimCheckpointWithoutDigest,
      activeSliceRef: 'slice:1',
      facts,
    });
    expect(
      await ledger.commitAcceptedPreDispatchCheckpoint({
        ...identity('operation:pre-dispatch-omitted-claim', 2),
        checkpoint: {
          ...omittedClaimCheckpointWithoutDigest,
          stateDigest: omittedClaimStateDigest,
        },
        checkpointEvent: {
          ...event(
            'event:pre-dispatch-omitted-claim',
            2,
            sha256(stableJson(command.checkpointEvent)),
          ),
          eventType: 'pre_dispatch_checkpoint_accepted',
          causationId: 'root',
          payloadDigest: omittedClaimStateDigest,
        },
        facts,
      }),
    ).toMatchObject({
      outcome: 'rejected',
      failureCode: 'pre_dispatch_active_claim_omitted',
    });
    releaseCurrentClaim(fixture.dbPath, {
      claimEventId: 'claim-event:omitted:released',
      claimId: 'claim:omitted',
      scopeRef: 'src/other.ts',
    });

    const released = openDatabase(fixture.dbPath);
    released.exec(
      `INSERT INTO ownership_claim_event
         (claim_event_id, session_id, claim_logical_id, source_claim_id,
          assignment_revision_id, scope_kind, scope_ref, mode, transition, snapshot_json, created_at)
       VALUES ('claim-event:released', 'session-1', 'claim:1', 'claim:1',
               'assignment-revision:1', 'path', 'src/file.ts', 'exclusive', 'released', '{}',
               '2026-08-10T01:01:00.000Z')`,
    );
    released.close();
    const staleClaimCheckpointWithoutDigest = {
      ...checkpointWithoutDigest,
      checkpointId: 'checkpoint:pre-dispatch-stale-claim',
      canonicalEventOffset: 2,
      sessionSequence: 2,
      sessionRevision: 2,
      projectionRevision: 2,
    };
    const staleClaimStateDigest = acceptedPreDispatchCheckpointStateDigest({
      checkpoint: staleClaimCheckpointWithoutDigest,
      activeSliceRef: 'slice:1',
      facts,
    });
    expect(
      await ledger.commitAcceptedPreDispatchCheckpoint({
        ...identity('operation:pre-dispatch-stale-claim', 2),
        checkpoint: {
          ...staleClaimCheckpointWithoutDigest,
          stateDigest: staleClaimStateDigest,
        },
        checkpointEvent: {
          ...event(
            'event:pre-dispatch-stale-claim',
            2,
            sha256(stableJson(command.checkpointEvent)),
          ),
          eventType: 'pre_dispatch_checkpoint_accepted',
          causationId: 'root',
          payloadDigest: staleClaimStateDigest,
        },
        facts,
      }),
    ).toMatchObject({
      outcome: 'rejected',
      failureCode: 'pre_dispatch_selected_claim_ref_missing_or_inactive',
    });

    insertCurrentClaim(fixture.dbPath, {
      claimEventId: 'claim-event:broader',
      claimId: 'claim:broader',
      scopeRef: 'src',
      createdAt: '2026-08-10T01:01:30.000Z',
    });
    const broaderClaimFacts = {
      ...facts,
      ownershipClaimEventRefs: ['claim-event:broader'],
    };
    const broaderClaimCheckpointWithoutDigest = {
      ...checkpointWithoutDigest,
      checkpointId: 'checkpoint:pre-dispatch-broader-claim',
      canonicalEventOffset: 2,
      sessionSequence: 2,
      sessionRevision: 2,
      projectionRevision: 2,
      resourceSnapshots: checkpointWithoutDigest.resourceSnapshots.map(resource => ({
        ...resource,
        resourceRef: 'src/nested/file.ts',
        ownershipClaimRef: 'claim:broader',
      })),
    };
    const broaderClaimStateDigest = acceptedPreDispatchCheckpointStateDigest({
      checkpoint: broaderClaimCheckpointWithoutDigest,
      activeSliceRef: 'slice:1',
      facts: broaderClaimFacts,
    });
    const broaderClaimCommand = {
      ...identity('operation:pre-dispatch-broader-claim', 2),
      checkpoint: {
        ...broaderClaimCheckpointWithoutDigest,
        stateDigest: broaderClaimStateDigest,
      },
      checkpointEvent: {
        ...event(
          'event:pre-dispatch-broader-claim',
          2,
          sha256(stableJson(command.checkpointEvent)),
        ),
        eventType: 'pre_dispatch_checkpoint_accepted' as const,
        causationId: 'root',
        payloadDigest: broaderClaimStateDigest,
      },
      facts: broaderClaimFacts,
    };
    expect(await ledger.commitAcceptedPreDispatchCheckpoint(broaderClaimCommand)).toMatchObject({
      outcome: 'committed',
      sessionRevision: 3,
      eventOffset: 2,
    });
    expect(await ledger.commitAcceptedPreDispatchCheckpoint(broaderClaimCommand)).toMatchObject({
      outcome: 'idempotent_replay',
      originalOutcome: 'committed',
    });
    ledger.close();
  });

  it('rejects unsafe recovery finalization contracts before any Phase-4 adapter can execute', () => {
    const command: FinalizeRuntimeLedgerRecoveryCommand = {
      ...identity('operation:recovery-finalize', 12),
      planId: 'plan:recovery',
      planRequestDigest: sha256('plan-request'),
      targetCheckpointRef: 'checkpoint:target',
      targetStateDigest: sha256('target-state'),
      safetyCheckpointRef: 'checkpoint:safety',
      recoveryOutcomeRef: 'outcome:recovered',
      outcome: 'recovered',
      expectedOldRecoveryEpoch: 3,
      nextRecoveryEpoch: 4,
      freshness: {
        inspectedSessionRevision: 12,
        inspectedCanonicalEventOffset: 22,
        inspectedProjectionRevision: 12,
        inspectedProjectionCursorRef: 'projection:12',
        workspaceIdentityRef: 'workspace:canonical',
        planExpiresAt: '2026-08-10T02:00:00.000Z',
        currentClaimSetDigest: sha256('claims-before'),
        externalEffectSetDigest: sha256('effects-current'),
        authorityDecisionRef: 'decision:recovery-approved',
        authorityScopeRef: 'scope:owned-resources',
        authorityDecision: 'approved',
      },
      freshRun: {
        runId: 'run:fresh',
        linkedFromRunId: 'run:1',
        linkedCheckpointRef: 'checkpoint:target',
        linkedPlanId: 'plan:recovery',
        linkedSafetyCheckpointRef: 'checkpoint:safety',
      },
      claimReaudit: {
        beforeClaimSetDigest: sha256('claims-before'),
        afterClaimSetDigest: sha256('claims-after'),
        auditRef: 'claim-audit:1',
        nonOverlapping: true,
      },
      projectionReconciliation: {
        state: 'fresh',
        sessionRevision: 13,
        eventOffset: 22,
        generationId: 'generation:13',
        manifestDigest: sha256('manifest'),
        pointerDigest: sha256('pointer'),
      },
      occurredAt,
    };
    expect(validateRuntimeLedgerRecoveryFinalizationCommand(command)).toEqual({ valid: true });
    expect(
      validateRuntimeLedgerRecoveryFinalizationCommand({
        ...command,
        nextRecoveryEpoch: 5,
      }),
    ).toEqual({
      valid: false,
      failureCode: 'recovery_finalization_epoch_or_revision_invalid',
    });
    expect(
      validateRuntimeLedgerRecoveryFinalizationCommand({
        ...command,
        claimReaudit: { ...command.claimReaudit, nonOverlapping: false },
      }),
    ).toEqual({
      valid: false,
      failureCode: 'recovery_finalization_claim_reaudit_failed',
    });
    expect(
      validateRuntimeLedgerRecoveryFinalizationCommand({
        ...command,
        projectionReconciliation: {
          ...command.projectionReconciliation,
          sessionRevision: 12,
        },
      }),
    ).toEqual({
      valid: false,
      failureCode: 'recovery_finalization_projection_not_reconciled',
    });
    expect(
      validateRuntimeLedgerRecoveryFinalizationCommand({
        ...command,
        freshness: {
          ...command.freshness,
          planExpiresAt: occurredAt,
        },
      }),
    ).toEqual({
      valid: false,
      failureCode: 'recovery_finalization_freshness_or_authority_invalid',
    });
  });
});
