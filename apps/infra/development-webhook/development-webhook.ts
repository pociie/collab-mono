import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';

export interface DevelopmentServiceWebhookV1 {
  schemaVersion: 'collab/development-service-webhook/v1';
  eventId: string;
  correlationId: string;
  idempotencyKey: string;
  occurredAt: string;
  source: { service: string; instance: string };
  target: { service: string; operation: string };
  trace?: { requestId?: string; runId?: string };
  replyTo?: string;
  payload: unknown;
}

export type DevelopmentWebhookVerification =
  | { ok: true }
  | {
      ok: false;
      code: 'disabled' | 'malformed' | 'expired' | 'signature-invalid' | 'loopback-required';
    };

export interface DevelopmentWebhookReceiver<TResult> {
  receive(input: { envelope: DevelopmentServiceWebhookV1; signature: string }): Promise<TResult>;
}

const VERSION = 'collab/development-service-webhook/v1' as const;

export function isDevelopmentWebhookEnabled(env: NodeJS.ProcessEnv = process.env): boolean {
  return env.NODE_ENV === 'development' && env.COLLAB_DEV_SERVICE_WEBHOOKS === '1';
}

export function createDevelopmentWebhookEnvelope(
  input: Omit<DevelopmentServiceWebhookV1, 'schemaVersion' | 'eventId' | 'occurredAt'> & {
    eventId?: string;
    occurredAt?: string;
  },
  secret: string,
): { envelope: DevelopmentServiceWebhookV1; signature: string } {
  assertLoopback(input.replyTo);
  const envelope: DevelopmentServiceWebhookV1 = {
    ...input,
    schemaVersion: VERSION,
    eventId: input.eventId ?? randomUUID(),
    occurredAt: input.occurredAt ?? new Date().toISOString(),
  };
  return { envelope, signature: sign(envelope, secret) };
}

export function verifyDevelopmentWebhookEnvelope(input: {
  envelope: DevelopmentServiceWebhookV1;
  signature: string;
  secret: string;
  env?: NodeJS.ProcessEnv;
  now?: Date;
  maxAgeMs?: number;
}): DevelopmentWebhookVerification {
  if (!isDevelopmentWebhookEnabled(input.env)) return { ok: false, code: 'disabled' };
  if (!isEnvelope(input.envelope) || !isLoopback(input.envelope.replyTo)) {
    return { ok: false, code: input.envelope.replyTo ? 'loopback-required' : 'malformed' };
  }
  const occurredAt = Date.parse(input.envelope.occurredAt);
  if (
    !Number.isFinite(occurredAt) ||
    Math.abs((input.now?.getTime() ?? Date.now()) - occurredAt) > (input.maxAgeMs ?? 60_000)
  ) {
    return { ok: false, code: 'expired' };
  }
  const expected = sign(input.envelope, input.secret);
  const received = Buffer.from(input.signature);
  const expectedBytes = Buffer.from(expected);
  if (received.length !== expectedBytes.length || !timingSafeEqual(received, expectedBytes)) {
    return { ok: false, code: 'signature-invalid' };
  }
  return { ok: true };
}

export function createDevelopmentWebhookReceiver<TResult>(input: {
  secret: string;
  env?: NodeJS.ProcessEnv;
  maxReplayEntries?: number;
  maxConcurrent?: number;
  replayTtlMs?: number;
  acceptSource: (source: DevelopmentServiceWebhookV1['source']) => boolean;
  acceptTarget: (target: DevelopmentServiceWebhookV1['target']) => boolean;
  handle: (envelope: DevelopmentServiceWebhookV1) => Promise<TResult>;
}): DevelopmentWebhookReceiver<TResult> {
  const maxReplayEntries = clampInteger(input.maxReplayEntries, 512, 1, 4_096);
  const maxConcurrent = clampInteger(input.maxConcurrent, 16, 1, 128);
  const replayTtlMs = clampInteger(input.replayTtlMs, 5 * 60_000, 1_000, 60 * 60_000);
  const replay = new Map<
    string,
    {
      fingerprint: string;
      eventId: string;
      createdAt: number;
      settled: boolean;
      result: Promise<TResult>;
    }
  >();
  const eventReplay = new Map<string, string>();
  let concurrent = 0;
  return {
    async receive(request) {
      const verified = verifyDevelopmentWebhookEnvelope({
        ...request,
        secret: input.secret,
        env: input.env,
      });
      if (!verified.ok) throw new Error(`development webhook rejected: ${verified.code}`);
      if (!input.acceptSource(request.envelope.source)) {
        throw new Error('development webhook rejected: source-not-registered');
      }
      if (!input.acceptTarget(request.envelope.target)) {
        throw new Error('development webhook rejected: target-not-registered');
      }
      pruneReplay(replay, eventReplay, Date.now() - replayTtlMs);
      const fingerprint = canonical(request.envelope);
      const previous = replay.get(request.envelope.idempotencyKey);
      if (previous) {
        if (previous.fingerprint !== fingerprint) {
          throw new Error('development webhook rejected: idempotency-conflict');
        }
        return previous.result;
      }
      const eventFingerprint = eventReplay.get(request.envelope.eventId);
      if (eventFingerprint && eventFingerprint !== fingerprint) {
        throw new Error('development webhook rejected: event-replay-conflict');
      }
      if (concurrent >= maxConcurrent) {
        throw new Error('development webhook rejected: concurrency-exhausted');
      }
      if (replay.size >= maxReplayEntries) {
        evictOldestSettledReplay(replay, eventReplay);
      }
      if (replay.size >= maxReplayEntries) {
        throw new Error('development webhook rejected: replay-capacity-exhausted');
      }
      concurrent += 1;
      const record = {
        fingerprint,
        eventId: request.envelope.eventId,
        createdAt: Date.now(),
        settled: false,
        result: Promise.resolve().then(() => input.handle(request.envelope)),
      };
      record.result = record.result.finally(() => {
        record.settled = true;
        concurrent -= 1;
      });
      replay.set(request.envelope.idempotencyKey, record);
      eventReplay.set(request.envelope.eventId, fingerprint);
      const result = record.result;
      return result;
    },
  };
}

function sign(envelope: DevelopmentServiceWebhookV1, secret: string) {
  if (!secret.trim()) throw new Error('development webhook secret is required');
  return `sha256=${createHmac('sha256', secret).update(canonical(envelope)).digest('hex')}`;
}

function assertLoopback(replyTo: string | undefined) {
  if (!isLoopback(replyTo)) throw new Error('development webhook replyTo must use a loopback URL');
}

function isLoopback(url: string | undefined) {
  if (!url) return true;
  try {
    const parsed = new URL(url);
    return (
      parsed.protocol === 'http:' && ['127.0.0.1', 'localhost', '::1'].includes(parsed.hostname)
    );
  } catch {
    return false;
  }
}

function isEnvelope(value: unknown): value is DevelopmentServiceWebhookV1 {
  if (!value || typeof value !== 'object') return false;
  const envelope = value as Partial<DevelopmentServiceWebhookV1>;
  return (
    envelope.schemaVersion === VERSION &&
    Boolean(
      envelope.eventId &&
      envelope.correlationId &&
      envelope.idempotencyKey &&
      envelope.occurredAt &&
      envelope.source?.service &&
      envelope.source.instance &&
      envelope.target?.service &&
      envelope.target.operation,
    )
  );
}

function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.entries(value as Record<string, unknown>)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, item]) => `${JSON.stringify(key)}:${canonical(item)}`)
      .join(',')}}`;
  }
  return JSON.stringify(value);
}

function clampInteger(value: number | undefined, fallback: number, min: number, max: number) {
  if (value === undefined) return fallback;
  if (!Number.isSafeInteger(value) || value < min || value > max) {
    throw new Error(`development webhook limit must be an integer between ${min} and ${max}`);
  }
  return value;
}

function pruneReplay<TResult>(
  replay: Map<
    string,
    {
      fingerprint: string;
      eventId: string;
      createdAt: number;
      settled: boolean;
      result: Promise<TResult>;
    }
  >,
  eventReplay: Map<string, string>,
  oldestAllowedAt: number,
) {
  for (const [idempotencyKey, record] of replay) {
    if (!record.settled || record.createdAt >= oldestAllowedAt) continue;
    replay.delete(idempotencyKey);
    eventReplay.delete(record.eventId);
  }
}

function evictOldestSettledReplay<TResult>(
  replay: Map<
    string,
    {
      fingerprint: string;
      eventId: string;
      createdAt: number;
      settled: boolean;
      result: Promise<TResult>;
    }
  >,
  eventReplay: Map<string, string>,
) {
  for (const [idempotencyKey, record] of replay) {
    if (!record.settled) continue;
    replay.delete(idempotencyKey);
    eventReplay.delete(record.eventId);
    return;
  }
}
