import { createHash } from 'node:crypto';
import { assertCredentialFreeDevelopmentWebhookPayload } from './development-webhook-http.js';
import type { DevelopmentServiceWebhookV1 } from './development-webhook.js';

export interface DevelopmentWebhookFixtureV1 {
  schemaVersion: 'collab/development-webhook-fixture/v1';
  recordedAt: string;
  target: DevelopmentServiceWebhookV1['target'];
  trace?: DevelopmentServiceWebhookV1['trace'];
  payload: Record<string, unknown>;
  result: Record<string, unknown>;
  integrity: { algorithm: 'sha256'; digest: string };
}

export class DevelopmentWebhookFixtureError extends Error {
  constructor(
    readonly code:
      | 'target-not-allowed'
      | 'field-not-allowed'
      | 'fixture-invalid'
      | 'integrity-invalid',
    message: string,
  ) {
    super(message);
    this.name = 'DevelopmentWebhookFixtureError';
  }
}

export function recordDevelopmentWebhookFixture(input: {
  envelope: DevelopmentServiceWebhookV1;
  result: unknown;
  allowedTargets: readonly DevelopmentServiceWebhookV1['target'][];
  allowedPayloadKeys: readonly string[];
  allowedResultKeys: readonly string[];
  recordedAt?: string;
}): DevelopmentWebhookFixtureV1 {
  assertAllowedTarget(input.envelope.target, input.allowedTargets);
  const payload = requireAllowedRecord(input.envelope.payload, input.allowedPayloadKeys, 'payload');
  const result = requireAllowedRecord(input.result, input.allowedResultKeys, 'result');
  assertCredentialFreeDevelopmentWebhookPayload(payload);
  assertCredentialFreeDevelopmentWebhookPayload(result);
  const recordedAt = input.recordedAt ?? new Date().toISOString();
  if (!Number.isFinite(Date.parse(recordedAt))) {
    throw new DevelopmentWebhookFixtureError(
      'fixture-invalid',
      'Development webhook fixture recordedAt is invalid.',
    );
  }
  const fixtureWithoutIntegrity = {
    schemaVersion: 'collab/development-webhook-fixture/v1' as const,
    recordedAt,
    target: { ...input.envelope.target },
    ...(input.envelope.trace ? { trace: requireTrace(input.envelope.trace) } : {}),
    payload,
    result,
  };
  return {
    ...fixtureWithoutIntegrity,
    integrity: {
      algorithm: 'sha256',
      digest: digest(fixtureWithoutIntegrity),
    },
  };
}

export function replayDevelopmentWebhookFixture<TResult extends Record<string, unknown>>(input: {
  fixture: DevelopmentWebhookFixtureV1;
  target: DevelopmentServiceWebhookV1['target'];
  allowedTargets: readonly DevelopmentServiceWebhookV1['target'][];
}): TResult {
  assertAllowedTarget(input.target, input.allowedTargets);
  assertAllowedTarget(input.fixture.target, input.allowedTargets);
  if (!sameTarget(input.fixture.target, input.target)) {
    throw new DevelopmentWebhookFixtureError(
      'target-not-allowed',
      'Development webhook fixture target does not match the requested operation.',
    );
  }
  if (
    input.fixture.schemaVersion !== 'collab/development-webhook-fixture/v1' ||
    input.fixture.integrity?.algorithm !== 'sha256'
  ) {
    throw new DevelopmentWebhookFixtureError(
      'fixture-invalid',
      'Development webhook fixture schema is invalid.',
    );
  }
  const { integrity, ...fixtureWithoutIntegrity } = input.fixture;
  if (digest(fixtureWithoutIntegrity) !== integrity.digest) {
    throw new DevelopmentWebhookFixtureError(
      'integrity-invalid',
      'Development webhook fixture integrity check failed.',
    );
  }
  assertCredentialFreeDevelopmentWebhookPayload(input.fixture.payload);
  assertCredentialFreeDevelopmentWebhookPayload(input.fixture.result);
  return structuredClone(input.fixture.result) as TResult;
}

function assertAllowedTarget(
  target: DevelopmentServiceWebhookV1['target'],
  allowedTargets: readonly DevelopmentServiceWebhookV1['target'][],
) {
  if (!allowedTargets.some(allowed => sameTarget(allowed, target))) {
    throw new DevelopmentWebhookFixtureError(
      'target-not-allowed',
      'Development webhook fixture target is not allowlisted.',
    );
  }
}

function sameTarget(
  left: DevelopmentServiceWebhookV1['target'],
  right: DevelopmentServiceWebhookV1['target'],
) {
  return left.service === right.service && left.operation === right.operation;
}

function requireAllowedRecord(value: unknown, allowedKeys: readonly string[], label: string) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new DevelopmentWebhookFixtureError(
      'fixture-invalid',
      `Development webhook fixture ${label} must be an object.`,
    );
  }
  const record = value as Record<string, unknown>;
  const allowlist = new Set(allowedKeys);
  const rejectedKey = Object.keys(record).find(key => !allowlist.has(key));
  if (rejectedKey) {
    throw new DevelopmentWebhookFixtureError(
      'field-not-allowed',
      `Development webhook fixture ${label} field is not allowlisted.`,
    );
  }
  return structuredClone(record);
}

function requireTrace(trace: DevelopmentServiceWebhookV1['trace']) {
  const result: DevelopmentServiceWebhookV1['trace'] = {};
  if (trace?.requestId) result.requestId = requireIdentifier(trace.requestId);
  if (trace?.runId) result.runId = requireIdentifier(trace.runId);
  return result;
}

function requireIdentifier(value: string) {
  const normalized = value.trim();
  if (!/^[A-Za-z0-9][A-Za-z0-9._:-]{0,191}$/u.test(normalized)) {
    throw new DevelopmentWebhookFixtureError(
      'fixture-invalid',
      'Development webhook fixture trace identifier is invalid.',
    );
  }
  return normalized;
}

function digest(value: unknown) {
  return createHash('sha256').update(canonical(value)).digest('hex');
}

function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.entries(value as Record<string, unknown>)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, item]) => `${JSON.stringify(key)}:${canonical(item)}`)
      .join(',')}}`;
  }
  return JSON.stringify(value);
}
