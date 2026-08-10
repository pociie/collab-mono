export type WorkHistoryClassification = 'public' | 'internal' | 'restricted';

export interface WorkHistoryEventSnapshot {
  readonly schemaVersion: 'collab-work-history-event/v1';
  readonly eventId: string;
  readonly eventType: string;
  readonly sessionRef: string;
  readonly sliceRef?: string;
  readonly runRef?: string;
  readonly assignmentRef?: string;
  readonly sessionSequence: number;
  readonly recoveryEpoch: number;
  readonly correlationId: string;
  readonly causationId: string | 'root';
  readonly actorRef: string;
  readonly authorityRef?: string;
  readonly classification: WorkHistoryClassification;
  readonly occurredAt: string;
  readonly evidenceRefs: readonly string[];
  readonly payloadDigest: string;
  readonly previousEventDigest?: string;
}

export class WorkHistoryInvariantError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'WorkHistoryInvariantError';
  }
}

const SHA256 = /^[a-f0-9]{64}$/;
const CLASSIFICATIONS = new Set<WorkHistoryClassification>(['public', 'internal', 'restricted']);

function requireText(value: string, field: string): string {
  const normalized = value.trim();
  if (!normalized) throw new WorkHistoryInvariantError(`${field} must not be empty`);
  return normalized;
}

function requireCounter(value: number, field: string, minimum: number): number {
  if (!Number.isSafeInteger(value) || value < minimum) {
    throw new WorkHistoryInvariantError(
      `${field} must be an integer greater than or equal to ${minimum}`,
    );
  }
  return value;
}

function requireDigest(value: string, field: string): string {
  if (!SHA256.test(value)) {
    throw new WorkHistoryInvariantError(`${field} must be a lowercase SHA-256 digest`);
  }
  return value;
}

function requireTimestamp(value: string): string {
  if (!Number.isFinite(Date.parse(value))) {
    throw new WorkHistoryInvariantError('occurredAt must be an ISO-compatible timestamp');
  }
  return value;
}

function uniqueRefs(values: readonly string[], field: string): readonly string[] {
  const normalized = values.map(value => requireText(value, field));
  if (new Set(normalized).size !== normalized.length) {
    throw new WorkHistoryInvariantError(`${field} must not contain duplicates`);
  }
  return normalized;
}

export class WorkHistoryEvent {
  private constructor(private readonly value: WorkHistoryEventSnapshot) {}

  static record(input: WorkHistoryEventSnapshot): WorkHistoryEvent {
    if (!CLASSIFICATIONS.has(input.classification)) {
      throw new WorkHistoryInvariantError('classification is not supported');
    }
    return new WorkHistoryEvent({
      schemaVersion: 'collab-work-history-event/v1',
      eventId: requireText(input.eventId, 'eventId'),
      eventType: requireText(input.eventType, 'eventType'),
      sessionRef: requireText(input.sessionRef, 'sessionRef'),
      sliceRef: input.sliceRef ? requireText(input.sliceRef, 'sliceRef') : undefined,
      runRef: input.runRef ? requireText(input.runRef, 'runRef') : undefined,
      assignmentRef: input.assignmentRef
        ? requireText(input.assignmentRef, 'assignmentRef')
        : undefined,
      sessionSequence: requireCounter(input.sessionSequence, 'sessionSequence', 1),
      recoveryEpoch: requireCounter(input.recoveryEpoch, 'recoveryEpoch', 0),
      correlationId: requireText(input.correlationId, 'correlationId'),
      causationId:
        input.causationId === 'root' ? 'root' : requireText(input.causationId, 'causationId'),
      actorRef: requireText(input.actorRef, 'actorRef'),
      authorityRef: input.authorityRef
        ? requireText(input.authorityRef, 'authorityRef')
        : undefined,
      classification: input.classification,
      occurredAt: requireTimestamp(input.occurredAt),
      evidenceRefs: uniqueRefs(input.evidenceRefs, 'evidenceRefs'),
      payloadDigest: requireDigest(input.payloadDigest, 'payloadDigest'),
      previousEventDigest: input.previousEventDigest
        ? requireDigest(input.previousEventDigest, 'previousEventDigest')
        : undefined,
    });
  }

  static rehydrate(snapshot: WorkHistoryEventSnapshot): WorkHistoryEvent {
    return this.record(snapshot);
  }

  toSnapshot(): WorkHistoryEventSnapshot {
    return {
      ...this.value,
      evidenceRefs: [...this.value.evidenceRefs],
    };
  }
}
