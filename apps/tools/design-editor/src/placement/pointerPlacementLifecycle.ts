export type PlacementPoint = {
  clientX: number;
  clientY: number;
};

export type PlacementPointerOrigin = PlacementPoint & {
  pointerId: number;
  pointerType: string;
  isPrimary: true;
};

export type PlacementPointerTermination =
  | {
      kind: 'pointer-up';
      point: PlacementPoint;
    }
  | {
      kind: 'pointer-cancel';
    };

export type PendingPlacementPointerLifecycle = {
  origin: PlacementPointerOrigin;
  termination(): PlacementPointerTermination | undefined;
  release(): void;
};

type PlacementPointerEvent = Pick<
  PointerEvent,
  'clientX' | 'clientY' | 'isPrimary' | 'pointerId' | 'pointerType'
>;

export function placementPointerOriginFromEvent(
  event: PlacementPointerEvent,
): PlacementPointerOrigin | undefined {
  if (!event.isPrimary || !Number.isSafeInteger(event.pointerId)) return undefined;
  return {
    clientX: event.clientX,
    clientY: event.clientY,
    pointerId: event.pointerId,
    pointerType: normalizedPointerType(event.pointerType),
    isPrimary: true,
  };
}

export function isInitiatingPlacementPointer(
  origin: PlacementPointerOrigin,
  event: PlacementPointerEvent,
) {
  return (
    event.isPrimary &&
    event.pointerId === origin.pointerId &&
    normalizedPointerType(event.pointerType) === origin.pointerType
  );
}

export function trackPendingPlacementPointer(
  origin: PlacementPointerOrigin,
  eventTarget: Window = window,
): PendingPlacementPointerLifecycle {
  let terminal: PlacementPointerTermination | undefined;
  let released = false;

  const onPointerUp = (event: PointerEvent) => {
    if (terminal || !isInitiatingPlacementPointer(origin, event)) return;
    terminal = {
      kind: 'pointer-up',
      point: {
        clientX: event.clientX,
        clientY: event.clientY,
      },
    };
  };
  const onPointerCancel = (event: PointerEvent) => {
    if (terminal || !isInitiatingPlacementPointer(origin, event)) return;
    terminal = { kind: 'pointer-cancel' };
  };

  eventTarget.addEventListener('pointerup', onPointerUp, true);
  eventTarget.addEventListener('pointercancel', onPointerCancel, true);

  return {
    origin,
    termination: () => terminal,
    release() {
      if (released) return;
      released = true;
      eventTarget.removeEventListener('pointerup', onPointerUp, true);
      eventTarget.removeEventListener('pointercancel', onPointerCancel, true);
    },
  };
}

function normalizedPointerType(pointerType: string) {
  return pointerType || 'mouse';
}
