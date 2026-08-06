import { describe, expect, it } from 'vitest';
import {
  PLACEMENT_CAPABILITIES,
  createPlacementDecision,
  evaluatePlacementCompatibility,
  placementReasonMessage,
  selectPlacementMode,
  type PlacementCandidate,
  type PlacementDropTarget,
} from './variantPlacementModel';

describe('variant placement compatibility', () => {
  it('accepts a registered style retarget as a reversible preview', () => {
    expect(
      evaluatePlacementCompatibility({
        candidate: styleCandidate(),
        target: dropTarget(),
        frozenLayoutContextRevision: 7,
        currentLayoutContextRevision: 7,
      }),
    ).toEqual({
      compatible: true,
      disposition: 'reversible-preview',
      mode: 'replace',
    });
  });

  it('rejects a stale current or hit-test layout revision', () => {
    expect(
      evaluatePlacementCompatibility({
        candidate: styleCandidate(),
        target: dropTarget(),
        frozenLayoutContextRevision: 7,
        currentLayoutContextRevision: 8,
      }),
    ).toMatchObject({ compatible: false, reason: 'stale-layout-context' });
    expect(
      evaluatePlacementCompatibility({
        candidate: styleCandidate(),
        target: dropTarget({ layoutContextRevision: 6 }),
        frozenLayoutContextRevision: 7,
        currentLayoutContextRevision: 7,
      }),
    ).toMatchObject({ compatible: false, reason: 'stale-layout-context' });
  });

  it('rejects invalid revisions before comparing them', () => {
    expect(
      evaluatePlacementCompatibility({
        candidate: styleCandidate(),
        target: dropTarget({ layoutContextRevision: -1 }),
        frozenLayoutContextRevision: 7,
        currentLayoutContextRevision: 7,
      }),
    ).toMatchObject({ compatible: false, reason: 'invalid-layout-revision' });
  });

  it('uses an image-specific reason unless a registered target accepts image assets', () => {
    const candidate: PlacementCandidate = {
      ...styleCandidate(),
      kind: 'image-concept',
      requiredCapability: PLACEMENT_CAPABILITIES.imageAsset,
    };
    expect(
      evaluatePlacementCompatibility({
        candidate,
        target: dropTarget(),
        frozenLayoutContextRevision: 7,
        currentLayoutContextRevision: 7,
      }),
    ).toMatchObject({ compatible: false, reason: 'image-asset-target-required' });
    expect(
      evaluatePlacementCompatibility({
        candidate,
        target: dropTarget({
          targetKind: 'slot',
          accepts: [PLACEMENT_CAPABILITIES.imageAsset],
        }),
        frozenLayoutContextRevision: 7,
        currentLayoutContextRevision: 7,
      }),
    ).toMatchObject({ compatible: true });
  });

  it('honors original-target-only candidates', () => {
    expect(
      evaluatePlacementCompatibility({
        candidate: styleCandidate({ retargetPolicy: 'original-target-only' }),
        target: dropTarget({ targetId: 'other-target' }),
        frozenLayoutContextRevision: 7,
        currentLayoutContextRevision: 7,
      }),
    ).toMatchObject({ compatible: false, reason: 'original-target-required' });
  });

  it('keeps structural candidates and targets proposal-only', () => {
    expect(
      evaluatePlacementCompatibility({
        candidate: styleCandidate({
          kind: 'component-recipe',
          executionPolicy: 'proposal-only',
        }),
        target: dropTarget(),
        frozenLayoutContextRevision: 7,
        currentLayoutContextRevision: 7,
      }),
    ).toEqual({
      compatible: true,
      disposition: 'proposal-only',
      mode: 'replace',
      reason: 'candidate-requires-structural-placement',
    });
    expect(
      evaluatePlacementCompatibility({
        candidate: styleCandidate(),
        target: dropTarget({ placementPolicy: 'proposal-only' }),
        frozenLayoutContextRevision: 7,
        currentLayoutContextRevision: 7,
      }),
    ).toMatchObject({
      compatible: true,
      disposition: 'proposal-only',
      reason: 'target-is-proposal-only',
    });
  });

  it('allows a state-driven recipe on an executable registered target', () => {
    expect(
      evaluatePlacementCompatibility({
        candidate: styleCandidate({
          id: 'recipe-bubble',
          kind: 'component-recipe',
          requiredCapability: 'component-recipe:runtime-static-correlation',
          supportedModes: ['replace'],
          executionPolicy: 'state-driven-recipe-preview',
        }),
        target: dropTarget({
          accepts: ['component-recipe:runtime-static-correlation'],
          modes: ['replace'],
        }),
        frozenLayoutContextRevision: 7,
        currentLayoutContextRevision: 7,
      }),
    ).toEqual({
      compatible: true,
      disposition: 'reversible-preview',
      mode: 'replace',
    });
  });

  it('rejects forbidden targets before selecting a mode', () => {
    expect(
      evaluatePlacementCompatibility({
        candidate: styleCandidate(),
        target: dropTarget({ placementPolicy: 'forbidden', modes: [] }),
        frozenLayoutContextRevision: 7,
        currentLayoutContextRevision: 7,
      }),
    ).toMatchObject({ compatible: false, reason: 'target-forbidden' });
  });
});

describe('placement mode selection', () => {
  it('selects an explicit mode only when both sides support it', () => {
    expect(
      selectPlacementMode({
        candidateModes: ['replace', 'inside'],
        targetModes: ['inside'],
        requestedMode: 'inside',
      }),
    ).toEqual({ selected: true, mode: 'inside' });
    expect(
      selectPlacementMode({
        candidateModes: ['replace'],
        targetModes: ['inside'],
        requestedMode: 'inside',
      }),
    ).toEqual({
      selected: false,
      reason: 'requested-mode-not-supported-by-candidate',
    });
    expect(
      selectPlacementMode({
        candidateModes: ['inside'],
        targetModes: ['replace'],
        requestedMode: 'inside',
      }),
    ).toEqual({
      selected: false,
      reason: 'requested-mode-not-supported-by-target',
    });
  });

  it('uses candidate preference then a deterministic fallback', () => {
    expect(
      selectPlacementMode({
        candidateModes: ['replace', 'inside'],
        targetModes: ['replace', 'inside'],
        preferredModes: ['inside'],
      }),
    ).toEqual({ selected: true, mode: 'inside' });
    expect(
      selectPlacementMode({
        candidateModes: ['after', 'before'],
        targetModes: ['before', 'after'],
      }),
    ).toEqual({ selected: true, mode: 'before' });
    expect(
      selectPlacementMode({
        candidateModes: ['inside'],
        targetModes: ['replace'],
      }),
    ).toEqual({ selected: false, reason: 'missing-compatible-mode' });
  });
});

describe('placement intent', () => {
  it('creates a revision-bound intent and clamps normalized coordinates', () => {
    expect(
      createPlacementDecision({
        candidate: styleCandidate(),
        target: dropTarget(),
        frozenLayoutContextRevision: 7,
        currentLayoutContextRevision: 7,
        normalizedPoint: { x: 1.2, y: -0.1 },
        siblingHint: 'after:row-2',
      }),
    ).toEqual({
      accepted: true,
      disposition: 'reversible-preview',
      intent: {
        mode: 'replace',
        containerTargetId: 'drop-target',
        anchorTargetId: 'drop-target',
        normalizedPoint: { x: 1, y: 0 },
        siblingHint: 'after:row-2',
        requiredCapability: 'style-variant',
        layoutContextRevision: 7,
      },
    });
  });

  it('requires an explicit anchor for before and after intents', () => {
    expect(
      createPlacementDecision({
        candidate: styleCandidate({
          supportedModes: ['before'],
          preferredModes: ['before'],
        }),
        target: dropTarget({ modes: ['before'] }),
        frozenLayoutContextRevision: 7,
        currentLayoutContextRevision: 7,
        normalizedPoint: { x: 0.5, y: 0.5 },
      }),
    ).toEqual({ accepted: false, reason: 'missing-anchor-target' });
  });

  it('rejects a non-finite normalized point instead of silently retargeting it', () => {
    expect(
      createPlacementDecision({
        candidate: styleCandidate(),
        target: dropTarget(),
        frozenLayoutContextRevision: 7,
        currentLayoutContextRevision: 7,
        normalizedPoint: { x: Number.NaN, y: 0.5 },
      }),
    ).toEqual({ accepted: false, reason: 'invalid-normalized-point' });
  });

  it('provides a user-facing message for every reason', () => {
    expect(placementReasonMessage('stale-layout-context')).toContain('레이아웃');
    expect(placementReasonMessage('candidate-requires-structural-placement')).toContain('제안');
  });
});

function styleCandidate(overrides: Partial<PlacementCandidate> = {}): PlacementCandidate {
  return {
    id: 'variant-a',
    kind: 'executable-style',
    originalTargetId: 'source-target',
    requiredCapability: PLACEMENT_CAPABILITIES.styleVariant,
    supportedModes: ['replace'],
    retargetPolicy: 'registered-compatible-target',
    executionPolicy: 'reversible-style-preview',
    ...overrides,
  };
}

function dropTarget(overrides: Partial<PlacementDropTarget> = {}): PlacementDropTarget {
  return {
    zoneId: 'zone-a',
    targetId: 'drop-target',
    selector: "[data-component='module-priority-table']",
    targetKind: 'component',
    accepts: [PLACEMENT_CAPABILITIES.styleVariant],
    modes: ['replace'],
    placementPolicy: 'reversible-preview',
    layoutContextRevision: 7,
    ...overrides,
  };
}
