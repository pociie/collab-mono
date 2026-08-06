import {
  createDevelopmentWebhookEnvelope,
  isDevelopmentWebhookEnabled,
  type DevelopmentServiceWebhookV1,
  type DevelopmentWebhookReceiver,
} from './development-webhook.js';

export const DEVELOPMENT_WEBHOOK_MAX_BODY_BYTES = 64 * 1024;
export const DEVELOPMENT_WEBHOOK_SIGNATURE_HEADER = 'x-collab-development-webhook-signature';

const FORBIDDEN_PAYLOAD_KEYS = new Set([
  'apikey',
  'authorization',
  'authjson',
  'cookie',
  'credential',
  'password',
  'refreshtoken',
  'secret',
  'token',
]);

export interface DevelopmentWebhookHttpClient {
  invoke<TResult>(input: {
    correlationId: string;
    idempotencyKey: string;
    target: DevelopmentServiceWebhookV1['target'];
    trace?: DevelopmentServiceWebhookV1['trace'];
    payload: unknown;
  }): Promise<TResult>;
  diagnostics(): DevelopmentWebhookDiagnostics;
}

export interface DevelopmentWebhookDiagnostics {
  schemaVersion: 'collab/development-webhook-diagnostics/v1';
  endpoint: string;
  circuitState: 'closed' | 'open' | 'half-open';
  totalInvocations: number;
  totalAttempts: number;
  succeeded: number;
  failed: number;
  timedOut: number;
  unavailable: number;
  consecutiveTransientFailures: number;
  lastFailureCode?: DevelopmentWebhookHttpError['code'];
  lastLatencyMs?: number;
  secretExposed: false;
  credentialPayloadRecorded: false;
}

export class DevelopmentWebhookHttpError extends Error {
  constructor(
    readonly code:
      | 'disabled'
      | 'endpoint-invalid'
      | 'payload-rejected'
      | 'request-too-large'
      | 'timeout'
      | 'receiver-unavailable'
      | 'circuit-open'
      | 'response-invalid'
      | 'receiver-rejected',
    message: string,
  ) {
    super(message);
    this.name = 'DevelopmentWebhookHttpError';
  }
}

export function createDevelopmentWebhookHttpClient(options: {
  endpoint: string;
  secret: string;
  source: DevelopmentServiceWebhookV1['source'];
  env?: NodeJS.ProcessEnv;
  fetchFn?: typeof fetch;
  timeoutMs?: number;
  maxAttempts?: number;
  maxBodyBytes?: number;
  circuitFailureThreshold?: number;
  circuitResetMs?: number;
}): DevelopmentWebhookHttpClient {
  const endpoint = requireLoopbackEndpoint(options.endpoint);
  const fetchFn = options.fetchFn ?? fetch;
  const timeoutMs = boundedInteger(options.timeoutMs, 5_000, 100, 30_000, 'timeout');
  const maxAttempts = boundedInteger(options.maxAttempts, 2, 1, 2, 'attempt count');
  const maxBodyBytes = boundedInteger(
    options.maxBodyBytes,
    DEVELOPMENT_WEBHOOK_MAX_BODY_BYTES,
    1_024,
    DEVELOPMENT_WEBHOOK_MAX_BODY_BYTES,
    'body size',
  );
  const circuitFailureThreshold = boundedInteger(
    options.circuitFailureThreshold,
    3,
    1,
    20,
    'circuit failure threshold',
  );
  const circuitResetMs = boundedInteger(
    options.circuitResetMs,
    1_000,
    100,
    60_000,
    'circuit reset interval',
  );
  const state: DevelopmentWebhookDiagnostics = {
    schemaVersion: 'collab/development-webhook-diagnostics/v1',
    endpoint: `${endpoint.origin}${endpoint.pathname}`,
    circuitState: 'closed',
    totalInvocations: 0,
    totalAttempts: 0,
    succeeded: 0,
    failed: 0,
    timedOut: 0,
    unavailable: 0,
    consecutiveTransientFailures: 0,
    secretExposed: false,
    credentialPayloadRecorded: false,
  };
  let circuitOpenedAt: number | undefined;
  let halfOpenProbeInFlight = false;

  return {
    async invoke<TResult>(input: {
      correlationId: string;
      idempotencyKey: string;
      target: DevelopmentServiceWebhookV1['target'];
      trace?: DevelopmentServiceWebhookV1['trace'];
      payload: unknown;
    }): Promise<TResult> {
      state.totalInvocations += 1;
      const startedAt = Date.now();
      const now = Date.now();
      if (circuitOpenedAt !== undefined) {
        if (now - circuitOpenedAt < circuitResetMs || halfOpenProbeInFlight) {
          const error = new DevelopmentWebhookHttpError(
            'circuit-open',
            'Development webhook circuit is open.',
          );
          recordFailure(state, error, Date.now() - startedAt);
          throw error;
        }
        state.circuitState = 'half-open';
        halfOpenProbeInFlight = true;
      }
      try {
        if (!isDevelopmentWebhookEnabled(options.env)) {
          throw new DevelopmentWebhookHttpError(
            'disabled',
            'Development service webhooks are disabled.',
          );
        }
        assertCredentialFreeDevelopmentWebhookPayload(input.payload);
        const signed = createDevelopmentWebhookEnvelope(
          {
            correlationId: requireIdentifier(input.correlationId, 'correlationId'),
            idempotencyKey: requireIdentifier(input.idempotencyKey, 'idempotencyKey'),
            source: requireParty(options.source, 'source'),
            target: requireParty(input.target, 'target'),
            ...(input.trace ? { trace: input.trace } : {}),
            payload: input.payload,
          },
          options.secret,
        );
        const body = JSON.stringify(signed.envelope);
        if (Buffer.byteLength(body) > maxBodyBytes) {
          throw new DevelopmentWebhookHttpError(
            'request-too-large',
            `Development webhook request exceeds ${maxBodyBytes} bytes.`,
          );
        }

        let lastFailure: unknown;
        for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
          state.totalAttempts += 1;
          try {
            const response = await fetchWithTimeout(fetchFn, endpoint, {
              body,
              signature: signed.signature,
              timeoutMs,
            });
            if (shouldRetry(response.status) && attempt < maxAttempts) continue;
            const result = await readResponse<TResult>(response, maxBodyBytes);
            recordSuccess(state, Date.now() - startedAt);
            circuitOpenedAt = undefined;
            return result;
          } catch (error) {
            if (error instanceof DevelopmentWebhookHttpError) {
              if (error.code !== 'receiver-unavailable' || attempt >= maxAttempts) throw error;
            } else if (attempt >= maxAttempts) {
              throw new DevelopmentWebhookHttpError(
                'receiver-unavailable',
                'Development webhook receiver is unavailable.',
              );
            }
            lastFailure = error;
          }
        }
        void lastFailure;
        throw new DevelopmentWebhookHttpError(
          'receiver-unavailable',
          'Development webhook receiver is unavailable.',
        );
      } catch (error) {
        const failure =
          error instanceof DevelopmentWebhookHttpError
            ? error
            : new DevelopmentWebhookHttpError(
                'receiver-unavailable',
                'Development webhook receiver is unavailable.',
              );
        recordFailure(state, failure, Date.now() - startedAt);
        if (
          isTransientFailure(failure.code) &&
          state.consecutiveTransientFailures >= circuitFailureThreshold
        ) {
          circuitOpenedAt = Date.now();
          state.circuitState = 'open';
        } else if (state.circuitState === 'half-open') {
          circuitOpenedAt = Date.now();
          state.circuitState = 'open';
        }
        throw failure;
      } finally {
        halfOpenProbeInFlight = false;
      }
    },
    diagnostics() {
      return { ...state };
    },
  };
}

export async function receiveDevelopmentWebhookHttpRequest<TResult>(input: {
  body: unknown;
  signature: string | undefined;
  receiver: DevelopmentWebhookReceiver<TResult>;
  maxBodyBytes?: number;
}): Promise<{
  statusCode: number;
  body:
    | { ok: true; eventId: string; result: TResult }
    | { ok: false; code: string; summary: string };
}> {
  const maxBodyBytes = boundedInteger(
    input.maxBodyBytes,
    DEVELOPMENT_WEBHOOK_MAX_BODY_BYTES,
    1_024,
    DEVELOPMENT_WEBHOOK_MAX_BODY_BYTES,
    'body size',
  );
  const encoded = safelyEncode(input.body);
  if (!encoded || Buffer.byteLength(encoded) > maxBodyBytes) {
    return rejected(413, 'request-too-large', 'Development webhook request is too large.');
  }
  if (!input.signature) {
    return rejected(401, 'signature-missing', 'Development webhook signature is required.');
  }
  if (!isDevelopmentWebhookEnvelope(input.body)) {
    return rejected(400, 'malformed', 'Development webhook envelope is malformed.');
  }
  try {
    assertCredentialFreeDevelopmentWebhookPayload(input.body.payload);
    const result = await input.receiver.receive({
      envelope: input.body,
      signature: input.signature,
    });
    return { statusCode: 200, body: { ok: true, eventId: input.body.eventId, result } };
  } catch (error) {
    return receiverError(error);
  }
}

export function assertCredentialFreeDevelopmentWebhookPayload(payload: unknown): void {
  const visit = (value: unknown, depth: number) => {
    if (depth > 20) {
      throw new DevelopmentWebhookHttpError(
        'payload-rejected',
        'Development webhook payload nesting is too deep.',
      );
    }
    if (Array.isArray(value)) {
      for (const item of value) visit(item, depth + 1);
      return;
    }
    if (!value || typeof value !== 'object') return;
    for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
      if (FORBIDDEN_PAYLOAD_KEYS.has(key.replaceAll(/[-_]/gu, '').toLowerCase())) {
        throw new DevelopmentWebhookHttpError(
          'payload-rejected',
          'Development webhook payload contains a forbidden credential field.',
        );
      }
      visit(item, depth + 1);
    }
  };
  visit(payload, 0);
}

async function fetchWithTimeout(
  fetchFn: typeof fetch,
  endpoint: URL,
  input: { body: string; signature: string; timeoutMs: number },
) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), input.timeoutMs);
  timer.unref?.();
  try {
    return await fetchFn(endpoint, {
      method: 'POST',
      redirect: 'error',
      headers: {
        'content-type': 'application/json',
        [DEVELOPMENT_WEBHOOK_SIGNATURE_HEADER]: input.signature,
      },
      body: input.body,
      signal: controller.signal,
    });
  } catch (error) {
    if (controller.signal.aborted) {
      throw new DevelopmentWebhookHttpError(
        'timeout',
        `Development webhook timed out after ${input.timeoutMs}ms.`,
      );
    }
    throw new DevelopmentWebhookHttpError(
      'receiver-unavailable',
      'Development webhook receiver is unavailable.',
    );
  } finally {
    clearTimeout(timer);
  }
}

async function readResponse<TResult>(response: Response, maxBodyBytes: number): Promise<TResult> {
  const contentLength = Number(response.headers.get('content-length'));
  if (Number.isFinite(contentLength) && contentLength > maxBodyBytes) {
    throw new DevelopmentWebhookHttpError(
      'response-invalid',
      'Development webhook response is too large.',
    );
  }
  const text = await response.text();
  if (!text || Buffer.byteLength(text) > maxBodyBytes) {
    throw new DevelopmentWebhookHttpError(
      'response-invalid',
      'Development webhook response is empty or too large.',
    );
  }
  let payload: unknown;
  try {
    payload = JSON.parse(text);
  } catch {
    throw new DevelopmentWebhookHttpError(
      'response-invalid',
      'Development webhook response is malformed.',
    );
  }
  if (!response.ok || !isSuccessfulResponse(payload)) {
    throw new DevelopmentWebhookHttpError(
      response.status >= 500 ? 'receiver-unavailable' : 'receiver-rejected',
      `Development webhook receiver rejected the request (HTTP ${response.status}).`,
    );
  }
  return payload.result as TResult;
}

function requireLoopbackEndpoint(value: string): URL {
  let endpoint: URL;
  try {
    endpoint = new URL(value);
  } catch {
    throw new DevelopmentWebhookHttpError(
      'endpoint-invalid',
      'Development webhook endpoint is invalid.',
    );
  }
  if (
    endpoint.protocol !== 'http:' ||
    !['127.0.0.1', 'localhost', '[::1]'].includes(endpoint.hostname) ||
    endpoint.username ||
    endpoint.password ||
    endpoint.search ||
    endpoint.hash
  ) {
    throw new DevelopmentWebhookHttpError(
      'endpoint-invalid',
      'Development webhook endpoint must be an uncredentialed loopback HTTP URL.',
    );
  }
  return endpoint;
}

function recordSuccess(state: DevelopmentWebhookDiagnostics, latencyMs: number) {
  state.succeeded += 1;
  state.consecutiveTransientFailures = 0;
  state.lastLatencyMs = latencyMs;
  state.circuitState = 'closed';
  delete state.lastFailureCode;
}

function recordFailure(
  state: DevelopmentWebhookDiagnostics,
  failure: DevelopmentWebhookHttpError,
  latencyMs: number,
) {
  state.failed += 1;
  state.lastFailureCode = failure.code;
  state.lastLatencyMs = latencyMs;
  if (failure.code === 'timeout') state.timedOut += 1;
  if (failure.code === 'receiver-unavailable') state.unavailable += 1;
  if (isTransientFailure(failure.code)) state.consecutiveTransientFailures += 1;
}

function isTransientFailure(code: DevelopmentWebhookHttpError['code']) {
  return code === 'timeout' || code === 'receiver-unavailable';
}

function requireIdentifier(value: string, label: string): string {
  const normalized = value.trim();
  if (!/^[A-Za-z0-9][A-Za-z0-9._:-]{0,191}$/u.test(normalized)) {
    throw new DevelopmentWebhookHttpError(
      'payload-rejected',
      `Development webhook ${label} is invalid.`,
    );
  }
  return normalized;
}

function requireParty<T extends { service: string }>(value: T, label: string): T {
  requireIdentifier(value.service, `${label}.service`);
  if ('instance' in value) requireIdentifier(String(value.instance), `${label}.instance`);
  if ('operation' in value) requireIdentifier(String(value.operation), `${label}.operation`);
  return value;
}

function boundedInteger(
  value: number | undefined,
  fallback: number,
  min: number,
  max: number,
  label: string,
) {
  if (value === undefined) return fallback;
  if (!Number.isSafeInteger(value) || value < min || value > max) {
    throw new Error(`Development webhook ${label} must be between ${min} and ${max}.`);
  }
  return value;
}

function safelyEncode(value: unknown): string | undefined {
  try {
    return JSON.stringify(value);
  } catch {
    return undefined;
  }
}

function isDevelopmentWebhookEnvelope(value: unknown): value is DevelopmentServiceWebhookV1 {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<DevelopmentServiceWebhookV1>;
  return (
    candidate.schemaVersion === 'collab/development-service-webhook/v1' &&
    typeof candidate.eventId === 'string' &&
    typeof candidate.correlationId === 'string' &&
    typeof candidate.idempotencyKey === 'string' &&
    typeof candidate.occurredAt === 'string' &&
    Boolean(candidate.source?.service && candidate.source.instance) &&
    Boolean(candidate.target?.service && candidate.target.operation)
  );
}

function isSuccessfulResponse(
  value: unknown,
): value is { ok: true; eventId: string; result: unknown } {
  return Boolean(
    value &&
    typeof value === 'object' &&
    (value as { ok?: unknown }).ok === true &&
    typeof (value as { eventId?: unknown }).eventId === 'string' &&
    'result' in value,
  );
}

function shouldRetry(status: number) {
  return status === 429 || status >= 500;
}

function rejected(statusCode: number, code: string, summary: string) {
  return { statusCode, body: { ok: false as const, code, summary } };
}

function receiverError(error: unknown) {
  const message = error instanceof Error ? error.message : '';
  if (message.endsWith('signature-invalid')) {
    return rejected(401, 'signature-invalid', 'Development webhook signature is invalid.');
  }
  if (message.endsWith('disabled')) {
    return rejected(503, 'disabled', 'Development service webhooks are disabled.');
  }
  if (message.endsWith('expired')) {
    return rejected(408, 'expired', 'Development webhook request has expired.');
  }
  if (message.endsWith('target-not-registered')) {
    return rejected(404, 'target-not-registered', 'Development webhook target is not registered.');
  }
  if (message.endsWith('source-not-registered')) {
    return rejected(403, 'source-not-registered', 'Development webhook source is not registered.');
  }
  if (message.endsWith('idempotency-conflict') || message.endsWith('event-replay-conflict')) {
    return rejected(
      409,
      'replay-conflict',
      'Development webhook replay conflicts with prior input.',
    );
  }
  if (message.endsWith('concurrency-exhausted') || message.endsWith('replay-capacity-exhausted')) {
    return rejected(
      429,
      'capacity-exhausted',
      'Development webhook receiver capacity is exhausted.',
    );
  }
  if (error instanceof DevelopmentWebhookHttpError && error.code === 'payload-rejected') {
    return rejected(400, error.code, error.message);
  }
  return rejected(400, 'rejected', 'Development webhook request was rejected.');
}
