import { describe, expect, it } from 'vitest';
import {
  authorizeReportResource,
  initializeReport,
  rehydrateReport,
} from '../index.js';

describe('report ownership and authorization', () => {
  it('restores the owning team from the initialization event', () => {
    const events = initializeReport({
      reportId: 'report-1',
      teamId: 'team-1',
      missionId: 'mission-1',
      title: 'Report',
    });
    expect(events).toEqual([expect.objectContaining({
      type: 'report.initialized',
      teamId: 'team-1',
    })]);
    expect(rehydrateReport(events)?.teamId).toBe('team-1');
  });

  it('allows observer reads, denies observer writes, and conceals cross-team targets', () => {
    const observer = {
      principalId: 'observer-1',
      memberships: [{ teamId: 'team-1', role: 'observer' as const }],
    };
    expect(authorizeReportResource(observer, 'team-1', 'read')).toMatchObject({ allowed: true });
    expect(authorizeReportResource(observer, 'team-1', 'write')).toEqual({
      allowed: false,
      reason: 'forbidden',
    });
    expect(authorizeReportResource(observer, 'team-2', 'read')).toEqual({
      allowed: false,
      reason: 'not-found',
    });
  });
});
