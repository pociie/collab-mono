import { afterEach, describe, expect, it } from 'vitest';
import {
  isInitiatingPlacementPointer,
  placementPointerOriginFromEvent,
  trackPendingPlacementPointer,
  type PlacementPointerOrigin,
} from './pointerPlacementLifecycle';

const activeLifecycles: Array<{ release(): void }> = [];

afterEach(() => {
  for (const lifecycle of activeLifecycles.splice(0)) lifecycle.release();
});

describe('pointer placement lifecycle', () => {
  it('pins only a primary initiating pointer identity', () => {
    expect(
      placementPointerOriginFromEvent({
        clientX: 12,
        clientY: 24,
        pointerId: 7,
        pointerType: 'touch',
        isPrimary: true,
      }),
    ).toEqual({
      clientX: 12,
      clientY: 24,
      pointerId: 7,
      pointerType: 'touch',
      isPrimary: true,
    });
    expect(
      placementPointerOriginFromEvent({
        clientX: 12,
        clientY: 24,
        pointerId: 8,
        pointerType: 'touch',
        isPrimary: false,
      }),
    ).toBeUndefined();
  });

  it('ignores secondary and mismatched pointers before recording the initiating release', () => {
    const origin = pointerOrigin();
    const lifecycle = trackPendingPlacementPointer(origin);
    activeLifecycles.push(lifecycle);

    dispatchPointer('pointerup', {
      pointerId: 12,
      pointerType: 'touch',
      isPrimary: false,
      clientX: 100,
      clientY: 120,
    });
    dispatchPointer('pointerup', {
      pointerId: 13,
      pointerType: 'pen',
      isPrimary: true,
      clientX: 130,
      clientY: 140,
    });
    expect(lifecycle.termination()).toBeUndefined();

    dispatchPointer('pointerup', {
      pointerId: 12,
      pointerType: 'touch',
      isPrimary: true,
      clientX: 150,
      clientY: 160,
    });
    dispatchPointer('pointercancel', {
      pointerId: 12,
      pointerType: 'touch',
      isPrimary: true,
      clientX: 170,
      clientY: 180,
    });

    expect(lifecycle.termination()).toEqual({
      kind: 'pointer-up',
      point: { clientX: 150, clientY: 160 },
    });
  });

  it('records an initiating cancellation exactly once and stops after release', () => {
    const origin = pointerOrigin();
    const lifecycle = trackPendingPlacementPointer(origin);
    activeLifecycles.push(lifecycle);

    dispatchPointer('pointercancel', {
      ...origin,
      clientX: 90,
      clientY: 95,
    });
    expect(lifecycle.termination()).toEqual({ kind: 'pointer-cancel' });

    lifecycle.release();
    dispatchPointer('pointerup', {
      ...origin,
      clientX: 200,
      clientY: 210,
    });
    expect(lifecycle.termination()).toEqual({ kind: 'pointer-cancel' });
  });

  it('matches pointer type and primary identity as well as pointer ID', () => {
    const origin = pointerOrigin();
    expect(isInitiatingPlacementPointer(origin, origin)).toBe(true);
    expect(isInitiatingPlacementPointer(origin, { ...origin, pointerType: 'mouse' })).toBe(false);
    expect(isInitiatingPlacementPointer(origin, { ...origin, isPrimary: false })).toBe(false);
    expect(isInitiatingPlacementPointer(origin, { ...origin, pointerId: 99 })).toBe(false);
  });
});

function pointerOrigin(): PlacementPointerOrigin {
  return {
    pointerId: 12,
    pointerType: 'touch',
    isPrimary: true,
    clientX: 40,
    clientY: 50,
  };
}

function dispatchPointer(
  type: 'pointerup' | 'pointercancel',
  input: {
    pointerId: number;
    pointerType: string;
    isPrimary: boolean;
    clientX: number;
    clientY: number;
  },
) {
  const event = new Event(type, { bubbles: true, cancelable: true });
  Object.defineProperties(event, {
    pointerId: { value: input.pointerId },
    pointerType: { value: input.pointerType },
    isPrimary: { value: input.isPrimary },
    clientX: { value: input.clientX },
    clientY: { value: input.clientY },
  });
  window.dispatchEvent(event);
}
