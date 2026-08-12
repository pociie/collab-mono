import type { Prisma } from '../../../generated/prisma/client.js';
import type { ReportActor } from '../../../application/ports/outbound/report-repository.js';
import type { ReportEvent } from '../../../domain/report/report-event.js';
import type { EventEnvelope } from '../event-sourcing/event-envelope.js';

type JsonObject = Record<string, unknown>;

export type PersistedReportEventRecord = {
  eventId: string;
  streamId: string;
  sequence: number;
  occurredAt: Date;
  envelope: unknown;
};

const isObject = (value: unknown): value is JsonObject =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isString = (value: unknown): value is string => typeof value === 'string';

const isOptionalString = (value: unknown): value is string | undefined =>
  value === undefined || isString(value);

const isInteger = (value: unknown): value is number => Number.isInteger(value);

const isNonNegativeInteger = (value: unknown): value is number => isInteger(value) && value >= 0;

const isStringArray = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every(isString);

const isIsoDateString = (value: unknown): value is string =>
  isString(value) && Number.isFinite(Date.parse(value));

const isCanonicalInstantString = (value: unknown): value is string => {
  if (!isIsoDateString(value)) return false;
  return new Date(value).toISOString() === value;
};

const isOneOf = <T extends string>(value: unknown, options: readonly T[]): value is T =>
  isString(value) && options.includes(value as T);

const isReportSection = (value: unknown): boolean =>
  isObject(value) &&
  isString(value.id) &&
  isString(value.goalId) &&
  isString(value.title) &&
  isString(value.summary) &&
  isNonNegativeInteger(value.order) &&
  isOptionalString(value.workflowId) &&
  isStringArray(value.stepIds) &&
  isStringArray(value.adjustmentRequestIds) &&
  isStringArray(value.evidenceIds);

const isSnapshotHierarchy = (value: unknown): boolean =>
  isObject(value) &&
  isString(value.rootId) &&
  (value.parentId === null || isString(value.parentId)) &&
  isNonNegativeInteger(value.depth) &&
  isStringArray(value.path);

const isStepSnapshot = (value: unknown): boolean =>
  isObject(value) &&
  isString(value.id) &&
  isString(value.stepId) &&
  isNonNegativeInteger(value.order) &&
  isString(value.status) &&
  isString(value.agentId) &&
  isOptionalString(value.promptTemplateId) &&
  isStringArray(value.promptRunIds) &&
  isStringArray(value.adjustmentRequestIds) &&
  isStringArray(value.evidenceIds);

const isWorkflowSnapshot = (value: unknown): boolean =>
  isObject(value) &&
  isString(value.id) &&
  isString(value.workflowId) &&
  isString(value.goalId) &&
  isString(value.status) &&
  isString(value.primaryAgent) &&
  Array.isArray(value.steps) &&
  value.steps.every(isStepSnapshot);

const isGoalSnapshot = (value: unknown): boolean =>
  isObject(value) &&
  isString(value.goalId) &&
  isNonNegativeInteger(value.order) &&
  isSnapshotHierarchy(value.hierarchy) &&
  (value.workflow === undefined || isWorkflowSnapshot(value.workflow));

const isWorkSnapshot = (value: unknown): boolean =>
  isObject(value) &&
  isString(value.id) &&
  isIsoDateString(value.capturedAt) &&
  isString(value.missionId) &&
  isSnapshotHierarchy(value.missionHierarchy) &&
  isStringArray(value.previousMissionIds) &&
  Array.isArray(value.goals) &&
  value.goals.every(isGoalSnapshot);

const isDocumentBlockSnapshot = (value: unknown): boolean =>
  isObject(value) &&
  isString(value.id) &&
  isString(value.type) &&
  isString(value.text) &&
  (value.candidate === undefined || typeof value.candidate === 'boolean');

const isDocumentSnapshot = (value: unknown): boolean =>
  isObject(value) &&
  isString(value.reportId) &&
  isString(value.missionId) &&
  isString(value.documentId) &&
  isString(value.documentTitle) &&
  isString(value.source) &&
  isIsoDateString(value.capturedAt) &&
  Array.isArray(value.blocks) &&
  value.blocks.every(isDocumentBlockSnapshot) &&
  isStringArray(value.candidateAnchorIds);

const isFeedback = (value: unknown): boolean =>
  isObject(value) &&
  isString(value.id) &&
  isString(value.sectionId) &&
  isOptionalString(value.goalId) &&
  isOptionalString(value.adjustmentRequestId) &&
  isString(value.authorId) &&
  isOptionalString(value.quote) &&
  isString(value.body) &&
  isOneOf(value.status, ['open', 'resolved']) &&
  isIsoDateString(value.createdAt);

const isDecisionRecord = (value: unknown): boolean =>
  isObject(value) &&
  isString(value.id) &&
  isString(value.sectionId) &&
  isString(value.goalId) &&
  isOptionalString(value.adjustmentRequestId) &&
  isStringArray(value.selectedOptionIds) &&
  isOptionalString(value.rationale) &&
  isOneOf(value.status, ['accepted', 'rejected']) &&
  isIsoDateString(value.decidedAt);

const isReviewSession = (value: unknown): boolean =>
  isObject(value) &&
  isString(value.id) &&
  isOneOf(value.status, ['open', 'resolved', 'submitted']) &&
  isIsoDateString(value.openedAt) &&
  (value.closedAt === undefined || isIsoDateString(value.closedAt)) &&
  Array.isArray(value.feedback) &&
  value.feedback.every(isFeedback) &&
  Array.isArray(value.decisions) &&
  value.decisions.every(isDecisionRecord);

const isEvidence = (value: unknown): boolean =>
  isObject(value) &&
  isString(value.id) &&
  isOneOf(value.kind, [
    'document',
    'design',
    'image',
    'code',
    'diff',
    'test_case',
    'text',
    'link',
    'before_after',
  ]) &&
  isString(value.label) &&
  isOptionalString(value.goalId) &&
  isOptionalString(value.workflowId) &&
  isOptionalString(value.stepId) &&
  isOptionalString(value.adjustmentRequestId) &&
  isOptionalString(value.ref) &&
  isOptionalString(value.preview) &&
  isOptionalString(value.beforeRef) &&
  isOptionalString(value.afterRef);

const isPublicationPackage = (value: unknown): boolean =>
  isObject(value) &&
  isString(value.id) &&
  isOneOf(value.target, ['github', 'pdf', 'notion']) &&
  isStringArray(value.evidenceIds) &&
  isOneOf(value.status, ['prepared', 'completed', 'failed']) &&
  isIsoDateString(value.preparedAt) &&
  (value.completedAt === undefined || isIsoDateString(value.completedAt)) &&
  isOptionalString(value.externalRef);

const isReportEvent = (value: unknown): value is ReportEvent => {
  if (!isObject(value) || !isString(value.type)) return false;

  switch (value.type) {
    case 'report.initialized':
      return (
        isString(value.reportId) &&
        isString(value.teamId) &&
        isString(value.missionId) &&
        isString(value.title)
      );
    case 'report.outline_captured':
      return Array.isArray(value.sections) && value.sections.every(isReportSection);
    case 'workspace.workflow_snapshot_captured':
      return isWorkSnapshot(value.snapshot);
    case 'workspace.result_submitted':
      return true;
    case 'document.snapshot_captured':
      return isDocumentSnapshot(value.snapshot);
    case 'review.session_opened':
      return isReviewSession(value.session);
    case 'review.feedback_recorded':
      return isString(value.sessionId) && isFeedback(value.feedback);
    case 'review.feedback_resolved':
      return (
        isString(value.sessionId) && isString(value.feedbackId) && isIsoDateString(value.resolvedAt)
      );
    case 'review.decision_accepted':
      return isString(value.sessionId) && isDecisionRecord(value.decision);
    case 'evidence.attached':
      return isEvidence(value.evidence);
    case 'publication.prepared':
      return isPublicationPackage(value.publication);
    case 'publication.completed':
      return (
        isString(value.publicationId) &&
        isIsoDateString(value.completedAt) &&
        isOptionalString(value.externalRef)
      );
    default:
      return false;
  }
};

const isReportActor = (value: unknown): value is ReportActor =>
  isObject(value) &&
  isOneOf(value.kind, ['user', 'agent', 'system']) &&
  isString(value.id) &&
  value.id.length > 0;

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const assertEnvelopeShape = (
  value: unknown,
  errorPrefix: string,
): asserts value is EventEnvelope => {
  if (!isObject(value)) throw new Error(`${errorPrefix}: envelope must be an object`);
  if (!isString(value.eventId) || !uuidPattern.test(value.eventId)) {
    throw new Error(`${errorPrefix}: eventId must be a UUID`);
  }
  if (!isString(value.streamId) || value.streamId.length === 0) {
    throw new Error(`${errorPrefix}: streamId must be a non-empty string`);
  }
  if (!isInteger(value.sequence) || value.sequence <= 0) {
    throw new Error(`${errorPrefix}: sequence must be a positive integer`);
  }
  if (!isCanonicalInstantString(value.occurredAt)) {
    throw new Error(`${errorPrefix}: occurredAt must be a canonical ISO instant`);
  }
  if (!isInteger(value.schemaVersion) || value.schemaVersion <= 0) {
    throw new Error(`${errorPrefix}: schemaVersion must be a positive integer`);
  }
  if (!isReportActor(value.actor)) throw new Error(`${errorPrefix}: malformed actor`);
  if (!isReportEvent(value.payload)) throw new Error(`${errorPrefix}: malformed payload`);
};

export const assertAppendEnvelope = (
  value: unknown,
  streamId: string,
  sequence: number,
): asserts value is EventEnvelope => {
  const errorPrefix = 'Invalid report event envelope';
  assertEnvelopeShape(value, errorPrefix);
  if (value.streamId !== streamId) {
    throw new Error(`${errorPrefix}: expected stream ${streamId}, actual ${value.streamId}`);
  }
  if (value.sequence !== sequence) {
    throw new Error(`${errorPrefix}: expected sequence ${sequence}, actual ${value.sequence}`);
  }
};

export const encodeEventEnvelope = (value: EventEnvelope): Prisma.InputJsonObject => {
  assertEnvelopeShape(value, 'Invalid report event envelope');
  const serialized = JSON.stringify(value);
  if (serialized === undefined)
    throw new Error('Invalid report event envelope: not JSON serializable');
  return JSON.parse(serialized) as Prisma.InputJsonObject;
};

export const decodeEventEnvelope = (record: PersistedReportEventRecord): EventEnvelope => {
  const errorPrefix = `Malformed persisted report event envelope ${record.eventId}`;
  assertEnvelopeShape(record.envelope, errorPrefix);
  const envelope = record.envelope;

  if (envelope.eventId.toLowerCase() !== record.eventId.toLowerCase()) {
    throw new Error(`${errorPrefix}: eventId does not match its record`);
  }
  if (envelope.streamId !== record.streamId) {
    throw new Error(`${errorPrefix}: streamId does not match its record`);
  }
  if (envelope.sequence !== record.sequence) {
    throw new Error(`${errorPrefix}: sequence does not match its record`);
  }
  if (Date.parse(envelope.occurredAt) !== record.occurredAt.getTime()) {
    throw new Error(`${errorPrefix}: occurredAt does not match its record`);
  }

  return envelope;
};
