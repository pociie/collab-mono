import type { RuntimeLedgerArtifactPort } from '../../../application/ports/outbound/runtime-ledger-artifact-port.js';
import type {
  RuntimeLedgerOperationReceipt,
  RuntimeSessionLedgerPort,
} from '../../../application/ports/outbound/runtime-ledger-session-port.js';
import type { SessionHandoffRepository } from '../../../application/ports/outbound/session-handoff-repository.js';
import {
  SessionHandoff,
  SessionHandoffInvariantError,
  type SessionHandoffAggregateSnapshot,
} from '../../../domain/session-handoff/index.js';
import type { WorkHistoryEventSnapshot } from '../../../domain/work-history/index.js';
import {
  canonicalSessionHandoffJson,
  sha256SessionHandoffDigest,
} from './sha256-session-handoff-capsule-digester.js';

const encoder = new TextEncoder();
const decoder = new TextDecoder('utf-8', { fatal: true });
const RECORD_REF_PREFIX = 'session-handoff-record:';
const HANDOFF_REF_PREFIX = 'session-handoff-id:';

export class SessionHandoffRepositoryConflictError extends Error {
  constructor(readonly code: string) {
    super(`session handoff repository conflict: ${code}`);
    this.name = 'SessionHandoffRepositoryConflictError';
  }
}

export interface RuntimeLedgerSessionHandoffRepositoryInput {
  readonly sessionId: string;
  readonly sliceRef: string;
  readonly principalRef: string;
  readonly authorityRef?: string;
  readonly ledger: RuntimeSessionLedgerPort;
  readonly artifacts: RuntimeLedgerArtifactPort;
  readonly now?: () => Date;
}

/**
 * Stores every aggregate version as an immutable value-safe artifact and appends
 * one digest-bound lifecycle fact to the canonical work-history stream.
 */
export class RuntimeLedgerSessionHandoffRepository implements SessionHandoffRepository {
  constructor(private readonly input: RuntimeLedgerSessionHandoffRepositoryInput) {}

  async findById(handoffId: string): Promise<SessionHandoffAggregateSnapshot | null> {
    const projection = await this.input.ledger.readProjectionSnapshot(this.input.sessionId);
    if (!projection) return null;
    const handoffRef = this.handoffRef(handoffId);
    const event = [...projection.events]
      .reverse()
      .find(candidate => candidate.evidenceRefs.includes(handoffRef));
    if (!event) return null;
    const artifactRef = event.evidenceRefs
      .find(ref => ref.startsWith(RECORD_REF_PREFIX))
      ?.slice(RECORD_REF_PREFIX.length);
    if (!artifactRef) throw new SessionHandoffInvariantError('handoff record ref is missing');
    const bytes = await this.input.artifacts.readVerified(artifactRef);
    if (!bytes || sha256SessionHandoffDigest(bytes) !== event.payloadDigest) {
      throw new SessionHandoffInvariantError('handoff record artifact no longer verifies');
    }
    const parsed = JSON.parse(decoder.decode(bytes)) as SessionHandoffAggregateSnapshot;
    const snapshot = SessionHandoff.rehydrate(parsed).toSnapshot();
    if (snapshot.capsule.handoffId !== handoffId) {
      throw new SessionHandoffInvariantError(
        'handoff record identity does not match its stream ref',
      );
    }
    return snapshot;
  }

  async save(snapshot: SessionHandoffAggregateSnapshot, expectedVersion: number): Promise<void> {
    const validated = SessionHandoff.rehydrate(snapshot).toSnapshot();
    if (validated.capsule.source.sessionRef !== this.input.sessionId) {
      throw new SessionHandoffRepositoryConflictError('source_session_mismatch');
    }
    if (validated.version !== expectedVersion + 1) {
      throw new SessionHandoffRepositoryConflictError('non_append_version');
    }

    const existing = await this.findById(validated.capsule.handoffId);
    if (existing?.version === validated.version) {
      if (canonicalSessionHandoffJson(existing) === canonicalSessionHandoffJson(validated)) return;
      throw new SessionHandoffRepositoryConflictError('version_payload_conflict');
    }
    if ((existing?.version ?? 0) !== expectedVersion) {
      throw new SessionHandoffRepositoryConflictError('expected_version_conflict');
    }

    const bytes = encoder.encode(canonicalSessionHandoffJson(validated));
    const payloadDigest = sha256SessionHandoffDigest(bytes);
    const stored = await this.input.artifacts.store({
      bytes,
      mediaType: 'application/vnd.collab.session-handoff-record+json',
      classification: 'internal',
      safety: {
        valueSafe: true,
        containsSecret: false,
        containsPrivateReasoning: false,
        containsRawToolOutput: false,
      },
      createdAt: this.now(),
    });
    if (
      (stored.outcome !== 'stored' && stored.outcome !== 'idempotent_replay') ||
      !stored.artifactRef ||
      stored.contentDigest !== payloadDigest
    ) {
      throw new Error(stored.failureCode ?? 'session_handoff_artifact_store_failed');
    }

    const projection = await this.input.ledger.readProjectionSnapshot(this.input.sessionId);
    if (!projection) throw new Error('session_handoff_runtime_ledger_session_missing');
    const previous = projection.events.at(-1);
    const event = this.eventFor(validated, stored.artifactRef, payloadDigest, previous);
    const operationId = `session-handoff:${validated.capsule.handoffId}:v${validated.version}`;
    const receipt = await this.input.ledger.appendEvent({
      operationId,
      requestDigest: sha256SessionHandoffDigest(
        canonicalSessionHandoffJson({ event, artifactRef: stored.artifactRef }),
      ),
      sessionId: this.input.sessionId,
      expectedSessionRevision: projection.sessionRevision,
      sliceRef: this.input.sliceRef,
      runId: validated.acceptance?.target.runRef ?? validated.capsule.source.runRef,
      principalRef: this.input.principalRef,
      authorityRef: this.input.authorityRef,
      correlationId: `session-handoff:${validated.capsule.handoffId}`,
      causationId: previous?.eventId ?? 'root',
      event,
    });
    this.assertCommitted(receipt);
  }

  private eventFor(
    snapshot: SessionHandoffAggregateSnapshot,
    artifactRef: string,
    payloadDigest: string,
    previous: WorkHistoryEventSnapshot | undefined,
  ): WorkHistoryEventSnapshot {
    return {
      schemaVersion: 'collab-work-history-event/v1',
      eventId: `session-handoff:${snapshot.capsule.handoffId}:v${snapshot.version}`,
      eventType: `session_handoff_${snapshot.lifecycleState}`,
      sessionRef: this.input.sessionId,
      sliceRef: this.input.sliceRef,
      runRef: snapshot.acceptance?.target.runRef ?? snapshot.capsule.source.runRef,
      sessionSequence: (previous?.sessionSequence ?? 0) + 1,
      recoveryEpoch: snapshot.capsule.source.recoveryEpoch,
      correlationId: `session-handoff:${snapshot.capsule.handoffId}`,
      causationId: previous?.eventId ?? 'root',
      actorRef: this.input.principalRef,
      authorityRef: this.input.authorityRef,
      classification: 'restricted',
      occurredAt: this.now(),
      evidenceRefs: [
        this.handoffRef(snapshot.capsule.handoffId),
        `${RECORD_REF_PREFIX}${artifactRef}`,
        ...(snapshot.capsuleDigest ? [`session-handoff-capsule:${snapshot.capsuleDigest}`] : []),
      ],
      payloadDigest,
      previousEventDigest: previous
        ? sha256SessionHandoffDigest(canonicalSessionHandoffJson(previous))
        : undefined,
    };
  }

  private assertCommitted(receipt: RuntimeLedgerOperationReceipt): void {
    if (receipt.outcome === 'committed' || receipt.outcome === 'idempotent_replay') return;
    if (receipt.outcome === 'revision_conflict' || receipt.outcome === 'operation_conflict') {
      throw new SessionHandoffRepositoryConflictError(receipt.outcome);
    }
    throw new Error(receipt.failureCode ?? `session_handoff_append_${receipt.outcome}`);
  }

  private handoffRef(handoffId: string): string {
    return `${HANDOFF_REF_PREFIX}${handoffId}`;
  }

  private now(): string {
    return (this.input.now?.() ?? new Date()).toISOString();
  }
}
