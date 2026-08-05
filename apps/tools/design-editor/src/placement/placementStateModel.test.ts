import { describe, expect, it } from 'vitest';
import {
  beginPlacementSession,
  cancelPlacementSession,
  commitPlacementSession,
  targetPlacementSession,
} from './placementStateModel';
import {
  PLACEMENT_CAPABILITIES,
  type PlacementCandidate,
  type PlacementDropTarget,
} from './variantPlacementModel';

describe('placement session state', () => {
  it('freezes the layout revision and commits only a compatible targeted decision', () => {
    const started = beginPlacementSession({
      id: 'drag-1',
      candidateId: 'variant-1',
      layoutContextRevision: 4,
    });
    const targeted = targetPlacementSession({
      session: started,
      candidate: candidate(),
      target: target(),
      currentLayoutContextRevision: 4,
      normalizedPoint: { x: 0.25, y: 0.75 },
    });

    expect(targeted).toMatchObject({
      ok: true,
      session: {
        phase: 'targeted',
        frozenLayoutContextRevision: 4,
        activeTargetId: 'target-1',
      },
      decision: { accepted: true, disposition: 'reversible-preview' },
    });
    if (!targeted.ok) throw new Error('Expected a compatible target.');
    expect(commitPlacementSession(targeted.session)).toMatchObject({
      ok: true,
      session: { phase: 'dropped' },
    });
  });

  it('rejects stale target evaluation without advancing the phase', () => {
    const update = targetPlacementSession({
      session: beginPlacementSession({
        id: 'drag-1',
        candidateId: 'variant-1',
        layoutContextRevision: 4,
      }),
      candidate: candidate(),
      target: target({ layoutContextRevision: 5 }),
      currentLayoutContextRevision: 5,
      normalizedPoint: { x: 0.5, y: 0.5 },
    });

    expect(update).toMatchObject({
      ok: false,
      reason: 'stale-layout-context',
      session: { phase: 'dragging', activeTargetId: undefined },
    });
  });

  it('rejects candidate substitution inside an active drag', () => {
    const update = targetPlacementSession({
      session: beginPlacementSession({
        id: 'drag-1',
        candidateId: 'variant-1',
        layoutContextRevision: 4,
      }),
      candidate: candidate({ id: 'variant-2' }),
      target: target(),
      currentLayoutContextRevision: 4,
      normalizedPoint: { x: 0.5, y: 0.5 },
    });
    expect(update).toMatchObject({
      ok: false,
      reason: 'candidate-session-mismatch',
      session: { phase: 'dragging' },
    });
  });

  it('handles pointer cancel, Escape, and reset as terminal cancellation', () => {
    for (const reason of ['pointer-cancel', 'escape', 'reset'] as const) {
      const cancelled = cancelPlacementSession(
        beginPlacementSession({
          id: `drag-${reason}`,
          candidateId: 'variant-1',
          layoutContextRevision: 4,
        }),
        reason,
      );
      expect(cancelled).toMatchObject({
        phase: 'cancelled',
        cancellationReason: reason,
      });
      expect(commitPlacementSession(cancelled)).toMatchObject({
        ok: false,
        reason: 'session-has-no-compatible-target',
      });
    }
  });

  it('rejects invalid session identity and revision at the start boundary', () => {
    expect(() =>
      beginPlacementSession({ id: '', candidateId: 'variant-1', layoutContextRevision: 4 }),
    ).toThrow('session id');
    expect(() =>
      beginPlacementSession({ id: 'drag-1', candidateId: '', layoutContextRevision: 4 }),
    ).toThrow('candidate id');
    expect(() =>
      beginPlacementSession({
        id: 'drag-1',
        candidateId: 'variant-1',
        layoutContextRevision: -1,
      }),
    ).toThrow('revision');
  });
});

function candidate(overrides: Partial<PlacementCandidate> = {}): PlacementCandidate {
  return {
    id: 'variant-1',
    kind: 'executable-style',
    originalTargetId: 'source-target',
    requiredCapability: PLACEMENT_CAPABILITIES.styleVariant,
    supportedModes: ['replace'],
    retargetPolicy: 'registered-compatible-target',
    executionPolicy: 'reversible-style-preview',
    ...overrides,
  };
}

function target(overrides: Partial<PlacementDropTarget> = {}): PlacementDropTarget {
  return {
    zoneId: 'zone-1',
    targetId: 'target-1',
    selector: "[data-component='module-priority-table']",
    targetKind: 'component',
    accepts: [PLACEMENT_CAPABILITIES.styleVariant],
    modes: ['replace'],
    placementPolicy: 'reversible-preview',
    layoutContextRevision: 4,
    ...overrides,
  };
}
