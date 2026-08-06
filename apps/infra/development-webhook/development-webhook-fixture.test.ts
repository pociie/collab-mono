import { describe, expect, it } from 'vitest';
import { createDevelopmentWebhookEnvelope } from './development-webhook.js';
import {
  recordDevelopmentWebhookFixture,
  replayDevelopmentWebhookFixture,
} from './development-webhook-fixture.js';

const target = { service: 'admin', operation: 'team-settings.read' };

describe('development webhook fixture', () => {
  it('records and explicitly replays only allowlisted operation fields', () => {
    const { envelope } = createDevelopmentWebhookEnvelope(
      {
        correlationId: 'request-1',
        idempotencyKey: 'request-1',
        source: { service: 'chat-gateway', instance: 'local-1' },
        target,
        trace: { requestId: 'request-1', runId: 'run-1' },
        payload: { teamId: 'team-a', userId: 'user-a' },
      },
      'session-secret',
    );
    const fixture = recordDevelopmentWebhookFixture({
      envelope,
      result: { teamId: 'team-a', revision: 4 },
      allowedTargets: [target],
      allowedPayloadKeys: ['teamId', 'userId'],
      allowedResultKeys: ['teamId', 'revision'],
      recordedAt: '2026-08-05T00:00:00.000Z',
    });

    expect(replayDevelopmentWebhookFixture({ fixture, target, allowedTargets: [target] })).toEqual({
      teamId: 'team-a',
      revision: 4,
    });
    expect(JSON.stringify(fixture)).not.toContain('session-secret');
    expect(fixture).not.toHaveProperty('signature');
  });

  it('rejects unknown fields, unregistered operations, and tampered fixtures', () => {
    const { envelope } = createDevelopmentWebhookEnvelope(
      {
        correlationId: 'request-1',
        idempotencyKey: 'request-1',
        source: { service: 'chat-gateway', instance: 'local-1' },
        target,
        payload: { teamId: 'team-a', authorization: 'forbidden' },
      },
      'session-secret',
    );
    expect(() =>
      recordDevelopmentWebhookFixture({
        envelope,
        result: { revision: 4 },
        allowedTargets: [target],
        allowedPayloadKeys: ['teamId'],
        allowedResultKeys: ['revision'],
      }),
    ).toThrow(/field is not allowlisted/u);

    const safeEnvelope = { ...envelope, payload: { teamId: 'team-a' } };
    const fixture = recordDevelopmentWebhookFixture({
      envelope: safeEnvelope,
      result: { revision: 4 },
      allowedTargets: [target],
      allowedPayloadKeys: ['teamId'],
      allowedResultKeys: ['revision'],
    });
    fixture.result.revision = 5;
    expect(() =>
      replayDevelopmentWebhookFixture({ fixture, target, allowedTargets: [target] }),
    ).toThrow(/integrity/u);
    expect(() =>
      replayDevelopmentWebhookFixture({
        fixture,
        target: { service: 'workspace', operation: 'workspace.read' },
        allowedTargets: [target],
      }),
    ).toThrow(/allowlisted/u);
  });
});
