import { describe, expect, it } from 'vitest';
import {
  PromptRunStatusNegotiationProjection,
  PromptRunStatusView,
} from './prompt-run-status-view.js';

describe('PromptRunStatusView', () => {
  it('adds negotiation and coordination projections without mutating the original snapshot', () => {
    const original = {
      now: '2026-07-01T00:00:00.000Z',
      activeCoordinations: [],
      recentResolvedCoordinations: [],
      activeNegotiationSessions: [],
      recentResolvedNegotiationSessions: [],
      marker: 'original',
    };

    const activeSessions = [
      { id: 'negotiation-active', status: 'open' },
    ];
    const recentResolvedSessions = [
      { id: 'negotiation-resolved', status: 'resolved' },
    ];
    const projection = PromptRunStatusNegotiationProjection.from({
      activeSessions,
      recentResolvedSessions,
      coordinationsFromSessions: sessions => sessions.map(session => ({
        id: `coordination-${session.id}`,
        status: session.status,
      })),
    });

    const status = PromptRunStatusView.from(original).withNegotiations(projection);

    expect(status).toMatchObject({
      now: original.now,
      marker: 'original',
      activeCoordinations: [{ id: 'coordination-negotiation-active', status: 'open' }],
      recentResolvedCoordinations: [{ id: 'coordination-negotiation-resolved', status: 'resolved' }],
      activeNegotiationSessions: activeSessions,
      recentResolvedNegotiationSessions: recentResolvedSessions,
    });
    expect(original.activeCoordinations).toEqual([]);
    expect(original.recentResolvedCoordinations).toEqual([]);
    expect(original.activeNegotiationSessions).toEqual([]);
    expect(original.recentResolvedNegotiationSessions).toEqual([]);
  });

  it('copies session arrays so later caller-side changes do not alter the projection', () => {
    const activeSessions = [{ id: 'active-1' }];
    const projection = PromptRunStatusNegotiationProjection.from({
      activeSessions,
      recentResolvedSessions: [],
      coordinationsFromSessions: sessions => sessions.map(session => ({ id: session.id })),
    });

    activeSessions.push({ id: 'active-2' });

    const status = PromptRunStatusView.from({}).withNegotiations(projection);

    expect(status.activeNegotiationSessions).toEqual([{ id: 'active-1' }]);
    expect(status.activeCoordinations).toEqual([{ id: 'active-1' }]);
  });
});
