import { describe, expect, it, vi } from 'vitest';
import { RoutingRecommendationWorkflowService } from './routing-recommendation-workflow.service.js';

type Client = {
  events: Array<{ event: string; payload: unknown }>;
  emit(event: string, payload: unknown): void;
};

function client(): Client {
  return {
    events: [],
    emit(event, payload) {
      this.events.push({ event, payload });
    },
  };
}

function workflow() {
  const runs = {
    applyRoutingRecommendationDecision: vi.fn(),
  };
  const runStatus = {
    snapshot: vi.fn(() => ({ now: '2026-07-01T00:00:00.000Z' })),
  };
  const clientPublisher = {
    runStatusSnapshot: vi.fn((client: Client, snapshot: unknown) => {
      client.emit('run_status_snapshot', { snapshot });
    }),
  };

  return {
    runs,
    runStatus,
    clientPublisher,
    service: new RoutingRecommendationWorkflowService(
      runs as never,
      runStatus as never,
      clientPublisher as never,
    ),
  };
}

describe('RoutingRecommendationWorkflowService', () => {
  it('settles accepted routing recommendations and publishes a run status snapshot', () => {
    const c = client();
    const setup = workflow();

    setup.service.settle(c, { id: 'recommendation-1', status: 'accepted' });

    expect(setup.runs.applyRoutingRecommendationDecision).toHaveBeenCalledWith(expect.objectContaining({
      recommendationId: 'recommendation-1',
      decision: 'accepted',
    }));
    expect(c.events).toEqual([{
      event: 'run_status_snapshot',
      payload: { snapshot: { now: '2026-07-01T00:00:00.000Z' } },
    }]);
  });

  it('ignores incomplete routing recommendation settlement requests', () => {
    const c = client();
    const setup = workflow();

    setup.service.settle(c, { status: 'accepted' });

    expect(setup.runs.applyRoutingRecommendationDecision).not.toHaveBeenCalled();
    expect(c.events).toEqual([]);
  });
});
