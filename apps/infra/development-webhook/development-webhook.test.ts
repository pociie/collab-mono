import { describe, expect, it, vi } from 'vitest';
import {
  createDevelopmentWebhookEnvelope,
  createDevelopmentWebhookReceiver,
  verifyDevelopmentWebhookEnvelope,
} from './development-webhook.js';

const env = { NODE_ENV: 'development', COLLAB_DEV_SERVICE_WEBHOOKS: '1' };
const payload = {
  correlationId: 'c-1',
  idempotencyKey: 'i-1',
  source: { service: 'chat', instance: 'one' },
  target: { service: 'admin', operation: 'team-settings.read' },
  payload: { teamId: 'team' },
};

describe('development webhook', () => {
  it('fails closed unless development and the explicit flag are both set', () => {
    const signed = createDevelopmentWebhookEnvelope(payload, 'secret');
    expect(verifyDevelopmentWebhookEnvelope({ ...signed, secret: 'secret', env: {} })).toEqual({
      ok: false,
      code: 'disabled',
    });
  });

  it('rejects non-loopback callbacks and modified bodies', () => {
    expect(() =>
      createDevelopmentWebhookEnvelope(
        { ...payload, replyTo: 'https://example.com/callback' },
        'secret',
      ),
    ).toThrow('loopback');
    const signed = createDevelopmentWebhookEnvelope(payload, 'secret');
    expect(
      verifyDevelopmentWebhookEnvelope({
        ...signed,
        envelope: { ...signed.envelope, payload: { teamId: 'other' } },
        secret: 'secret',
        env,
      }),
    ).toEqual({ ok: false, code: 'signature-invalid' });
  });

  it('replays an identical idempotency key and rejects a conflicting body', async () => {
    const handle = vi.fn(async () => ({ ok: true }));
    const receiver = createDevelopmentWebhookReceiver({
      secret: 'secret',
      env,
      acceptSource: source => source.service === 'chat',
      acceptTarget: target =>
        target.service === 'admin' && target.operation === 'team-settings.read',
      handle,
    });
    const signed = createDevelopmentWebhookEnvelope(payload, 'secret');
    await expect(receiver.receive(signed)).resolves.toEqual({ ok: true });
    await expect(receiver.receive(signed)).resolves.toEqual({ ok: true });
    expect(handle).toHaveBeenCalledTimes(1);
    const conflicting = createDevelopmentWebhookEnvelope(
      { ...payload, payload: { teamId: 'other' } },
      'secret',
    );
    conflicting.envelope.idempotencyKey = signed.envelope.idempotencyKey;
    conflicting.signature = createDevelopmentWebhookEnvelope(
      conflicting.envelope,
      'secret',
    ).signature;
    await expect(receiver.receive(conflicting)).rejects.toThrow('idempotency-conflict');
  });

  it('bounds concurrent new deliveries while retaining exact idempotent replay', async () => {
    let release!: () => void;
    const blocked = new Promise<void>(resolve => {
      release = resolve;
    });
    const handle = vi.fn(async () => {
      await blocked;
      return { ok: true };
    });
    const receiver = createDevelopmentWebhookReceiver({
      secret: 'secret',
      env,
      maxConcurrent: 1,
      acceptSource: () => true,
      acceptTarget: () => true,
      handle,
    });
    const first = createDevelopmentWebhookEnvelope(payload, 'secret');
    const firstResult = receiver.receive(first);
    const replayResult = receiver.receive(first);
    await Promise.resolve();
    expect(handle).toHaveBeenCalledTimes(1);

    const second = createDevelopmentWebhookEnvelope(
      { ...payload, idempotencyKey: 'i-2' },
      'secret',
    );
    await expect(receiver.receive(second)).rejects.toThrow('concurrency-exhausted');
    release();
    await expect(firstResult).resolves.toEqual({ ok: true });
    await expect(replayResult).resolves.toEqual({ ok: true });
  });
});
