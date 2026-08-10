import { rmSync, writeFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { FilesystemSessionHandoffContentStore } from '../adapters/outbound/session-handoff/filesystem-session-handoff-content-store.js';
import { RuntimeLedgerSessionHandoffRepository } from '../adapters/outbound/session-handoff/runtime-ledger-session-handoff-repository.js';
import { Sha256SessionHandoffCapsuleDigester } from '../adapters/outbound/session-handoff/sha256-session-handoff-capsule-digester.js';
import { FilesystemRuntimeLedgerArtifactStore } from '../adapters/outbound/work-history-ledger/filesystem-runtime-ledger-artifact-store.js';
import { createSqliteWorkHistoryLedger } from '../adapters/outbound/work-history-ledger/sqlite-work-history-ledger.js';
import { ManageSessionHandoffUseCase } from '../application/use-cases/session-handoff/manage-session-handoff-use-case.js';
import type { SealSessionHandoffInput } from '../application/ports/inbound/manage-session-handoff.js';
import {
  SESSION_HANDOFF_PRERESUME_OPERATIONS,
  SESSION_HANDOFF_READINESS_CHECKS,
  type SessionHandoffResumeReadinessInput,
} from '../domain/session-handoff/index.js';
import { openDatabase, sha256, temporaryLedgerPath } from './work-history-ledger-test-helpers.js';

const roots: string[] = [];
const occurredAt = '2026-08-10T08:00:00.000Z';
const prefixed = (value: string) => `sha256:${sha256(value)}` as const;

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

function sealInput(): SealSessionHandoffInput {
  return {
    handoffId: 'handoff:persistence',
    handoffMode: 'full_ownership_transfer',
    purpose: 'Persist append-only handoff facts',
    checkpoint: {
      checkpointId: 'checkpoint:persistence',
      checkpointKind: 'pause',
      sessionRef: 'session-1',
      sliceRef: 'slice:1',
      runRef: 'run:source',
      recoveryEpoch: 0,
      canonicalEventOffset: 0,
      sessionSequence: 0,
      sessionRevision: 1,
      projectionRevision: 1,
      stateDigest: sha256('state'),
      sourceRevisionRef: 'commit:source',
      resourceSnapshots: [],
      validationRefs: [],
      decisionRefs: [],
      externalEffectRefs: [],
      continuationRef: 'continuation:source',
      createdAt: occurredAt,
      createdBy: 'principal:source',
    },
    source: { coordinatorRef: 'coordinator:source', workspaceRef: 'workspace:1' },
    targetIntent: { workspaceRef: 'workspace:1', targetConstraintRefs: [] },
    work: {
      settledTaskRefs: [],
      settledOutputRefs: [],
      validationRefs: [],
      pendingAttempts: [],
      blockerRefs: [],
      nextActions: ['Continue in a distinct target'],
      stopConditions: ['Stop on ledger drift'],
    },
    ownershipClaims: [],
    contentEvidenceRefs: [
      'free_form_reason',
      'natural_language_rationale',
      'provider_exposed_chain_of_thought',
      'raw_prompt',
      'provider_exposed_internal_judgment',
      'lifecycle_narrative',
    ].map(kind => ({
      kind,
      availability: 'not_exposed',
      classification: 'restricted',
      accessPolicyRef: 'access:owner',
      retentionPolicyRef: 'retention:availability-only',
    })) as SealSessionHandoffInput['contentEvidenceRefs'],
    externalControlPlaneRefs: [],
    humanGateRefs: [],
    freshness: {
      sealedAt: occurredAt,
      expiresAt: '2026-08-10T09:00:00.000Z',
      preconditionDigest: prefixed('precondition'),
    },
  };
}

async function persistenceFixture() {
  const fixture = temporaryLedgerPath('collab-session-handoff-persistence-');
  roots.push(fixture.root);
  const ledger = createSqliteWorkHistoryLedger({
    dbPath: fixture.dbPath,
    now: () => occurredAt,
  });
  expect(await ledger.initialize()).toMatchObject({
    status: 'virgin_database',
    schemaVersion: 4,
  });
  await ledger.createOrResumeSession({
    operationId: 'operation:create-session-handoff-source',
    requestDigest: sha256('create-session-handoff-source'),
    sessionId: 'session-1',
    expectedSessionRevision: 0,
    sliceRef: 'slice:1',
    runId: 'run:source',
    principalRef: 'principal:source',
    authorityRef: 'authority:source',
    correlationId: 'correlation:source',
    causationId: 'root',
    activeSliceRef: 'slice:1',
    occurredAt,
  });
  const repository = new RuntimeLedgerSessionHandoffRepository({
    sessionId: 'session-1',
    sliceRef: 'slice:1',
    principalRef: 'principal:source',
    authorityRef: 'authority:source',
    ledger,
    artifacts: new FilesystemRuntimeLedgerArtifactStore(fixture.memoryRoot),
    now: () => new Date(occurredAt),
  });
  return { fixture, ledger, repository };
}

describe('session handoff persistence adapters', () => {
  it('appends digest-bound capsule, offer, acceptance, transfer, and resume records without a schema migration', async () => {
    const { fixture, ledger, repository } = await persistenceFixture();
    const manage = new ManageSessionHandoffUseCase(
      repository,
      new Sha256SessionHandoffCapsuleDigester(),
    );
    const sealed = await manage.seal(sealInput());
    await manage.offer({
      handoffId: sealed.capsule.handoffId,
      capsuleDigest: sealed.capsuleDigest!,
      deliveryRef: 'delivery:1',
    });
    await manage.accept({
      handoffId: sealed.capsule.handoffId,
      capsuleDigest: sealed.capsuleDigest!,
      target: {
        sessionRef: 'session:target',
        runRef: 'run:target',
        recoveryEpoch: 1,
        coordinatorRef: 'coordinator:target',
        workspaceRef: 'workspace:1',
      },
      observed: {
        checkpointRef: 'checkpoint:persistence',
        canonicalEventOffset: 0,
        sessionRevision: 1,
        projectionRevision: 1,
        stateDigest: prefixed('state'),
        sourceRevision: 'commit:source',
        preconditionDigest: prefixed('precondition'),
      },
      acceptedClaimRefs: [],
      resolvedHumanGateRefs: [],
      recordedAt: '2026-08-10T08:10:00.000Z',
    });
    const transferred = await manage.transfer({
      handoffId: sealed.capsule.handoffId,
      capsuleDigest: sealed.capsuleDigest!,
      settlements: [],
      recordedAt: '2026-08-10T08:11:00.000Z',
    });
    const readiness: SessionHandoffResumeReadinessInput = {
      reportId: 'readiness:persistence',
      capsuleDigest: sealed.capsuleDigest!,
      evaluatedAt: '2026-08-10T08:20:00.000Z',
      targetSessionRef: 'session:target',
      targetRunRef: 'run:target',
      targetRecoveryEpoch: 1,
      observed: {
        checkpointRef: 'checkpoint:persistence',
        canonicalEventOffset: 0,
        sessionRevision: 1,
        projectionRevision: 1,
        stateDigest: prefixed('state'),
        sourceRevision: 'commit:source',
        preconditionDigest: prefixed('precondition'),
      },
      readinessChecks: SESSION_HANDOFF_READINESS_CHECKS.map(code => ({
        code,
        status: 'passed',
        evidenceRefs: [`evidence:${code}`],
      })),
      operationReceipts: SESSION_HANDOFF_PRERESUME_OPERATIONS.map((kind, index) => ({
        sequence: index + 1,
        kind,
        status: 'passed',
        receiptRefs: [`receipt:${kind}`],
      })),
      retryAttempts: [],
      reconciledUnknownOutcomeAttemptRefs: [],
      unresolvedHumanGateRefs: [],
    };
    await manage.recordResumed({
      handoffId: sealed.capsule.handoffId,
      readiness,
      resumeReceiptRef: 'receipt:resume',
      recordedAt: '2026-08-10T08:21:00.000Z',
    });

    expect(transferred.lifecycleState).toBe('transferring');
    expect(await repository.findById(sealed.capsule.handoffId)).toMatchObject({
      version: 5,
      lifecycleState: 'resumed',
      capsuleDigest: sealed.capsuleDigest,
    });
    const projection = await ledger.readProjectionSnapshot('session-1');
    expect(projection?.events.map(event => event.eventType)).toEqual([
      'session_handoff_sealed',
      'session_handoff_offered',
      'session_handoff_accepted',
      'session_handoff_transferring',
      'session_handoff_resumed',
    ]);
    const db = openDatabase(fixture.dbPath);
    expect(
      db.prepare('SELECT version FROM runtime_schema_state WHERE singleton_id = 1').get(),
    ).toEqual({ version: 4 });
    expect(
      db
        .prepare(
          "SELECT COUNT(*) AS count FROM managed_document WHERE document_id LIKE 'issue42.phase0r.%'",
        )
        .get(),
    ).toEqual({ count: 0 });
    db.close();
    ledger.close();
  });

  it('rejects stale aggregate versions and detects a tampered immutable lifecycle artifact', async () => {
    const { fixture, ledger, repository } = await persistenceFixture();
    const manage = new ManageSessionHandoffUseCase(
      repository,
      new Sha256SessionHandoffCapsuleDigester(),
    );
    const sealed = await manage.seal(sealInput());
    const offered = await manage.offer({
      handoffId: sealed.capsule.handoffId,
      capsuleDigest: sealed.capsuleDigest!,
      deliveryRef: 'delivery:1',
    });
    await expect(repository.save(offered, 0)).rejects.toThrow('non_append_version');

    const projection = await ledger.readProjectionSnapshot('session-1');
    const artifactRef = projection?.events
      .at(-1)
      ?.evidenceRefs.find(ref => ref.startsWith('session-handoff-record:'))
      ?.slice('session-handoff-record:'.length);
    expect(artifactRef).toMatch(/^sha256:/);
    writeFileSync(
      `${fixture.memoryRoot}/objects/sha256/${artifactRef!.slice('sha256:'.length)}`,
      'tampered',
    );
    await expect(repository.findById(sealed.capsule.handoffId)).rejects.toThrow(
      'artifact no longer verifies',
    );
    ledger.close();
  });

  it('stores captured managed content separately and never materializes unavailable reasoning', async () => {
    const fixture = temporaryLedgerPath('collab-session-handoff-content-');
    roots.push(fixture.root);
    const store = new FilesystemSessionHandoffContentStore(fixture.memoryRoot);
    const bytes = new TextEncoder().encode('provider-exposed rationale');
    const stored = await store.store({
      kind: 'natural_language_rationale',
      classification: 'confidential',
      bytes,
      expectedDigest: `sha256:${sha256(bytes)}`,
      accessPolicyRef: 'access:owner',
      retentionPolicyRef: 'retention:short',
      capturedAt: occurredAt,
    });
    expect(stored).toMatchObject({
      outcome: 'stored',
      evidence: {
        availability: 'captured',
        contentRef: `session-handoff-content:sha256:${sha256(bytes)}`,
      },
    });
    if ('evidence' in stored) {
      expect(Array.from((await store.readVerified(stored.evidence)) ?? [])).toEqual(
        Array.from(bytes),
      );
      expect(
        await store.readVerified({
          kind: 'provider_exposed_chain_of_thought',
          availability: 'not_exposed',
          classification: 'restricted',
          accessPolicyRef: 'access:owner',
          retentionPolicyRef: 'retention:availability-only',
        }),
      ).toBeNull();
    }
    expect(
      await store.store({
        kind: 'raw_prompt',
        classification: 'restricted',
        bytes,
        expectedDigest: prefixed('wrong'),
        accessPolicyRef: 'access:owner',
        retentionPolicyRef: 'retention:short',
        capturedAt: occurredAt,
      }),
    ).toEqual({ outcome: 'rejected', failureCode: 'invalid_managed_content' });
  });
});
