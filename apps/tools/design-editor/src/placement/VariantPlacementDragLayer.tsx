import { useEffect, useLayoutEffect, useRef, type PointerEvent as ReactPointerEvent } from 'react';
import {
  isInitiatingPlacementPointer,
  type PlacementPointerOrigin,
} from './pointerPlacementLifecycle';

export interface VariantPlacementDragLayerProps {
  title: string;
  inputMethod: 'pointer' | 'keyboard';
  pointer: { x: number; y: number };
  feedback: string;
  compatible: boolean;
  targetPosition?: number;
  targetCount?: number;
  indicatorRect?: { top: number; left: number; width: number; height: number };
  initiatingPointer?: PlacementPointerOrigin;
  onPointerMove(point: { clientX: number; clientY: number }): void;
  onPointerUp(point: { clientX: number; clientY: number }): void;
  onPointerLifecycleReady?(): void;
  onSelectPreviousTarget(): void;
  onSelectNextTarget(): void;
  onConfirm(): void;
  onCancel(reason: 'pointer-cancel' | 'escape'): void;
}

export function VariantPlacementDragLayer({
  title,
  inputMethod,
  pointer,
  feedback,
  compatible,
  targetPosition,
  targetCount,
  indicatorRect,
  initiatingPointer,
  onPointerMove,
  onPointerUp,
  onPointerLifecycleReady,
  onSelectPreviousTarget,
  onSelectNextTarget,
  onConfirm,
  onCancel,
}: VariantPlacementDragLayerProps) {
  const layerRef = useRef<HTMLDivElement>(null);
  const pointerFinishedRef = useRef(false);
  const onPointerUpRef = useRef(onPointerUp);
  const onCancelRef = useRef(onCancel);
  const onPointerLifecycleReadyRef = useRef(onPointerLifecycleReady);
  onPointerUpRef.current = onPointerUp;
  onCancelRef.current = onCancel;
  onPointerLifecycleReadyRef.current = onPointerLifecycleReady;

  useEffect(() => {
    pointerFinishedRef.current = false;
    if (inputMethod === 'keyboard') {
      layerRef.current?.focus({ preventScroll: true });
    }
  }, [inputMethod, title]);

  useLayoutEffect(() => {
    if (inputMethod !== 'pointer' || !initiatingPointer) return;
    const finish = (event: globalThis.PointerEvent) => {
      if (pointerFinishedRef.current || !isInitiatingPlacementPointer(initiatingPointer, event)) {
        return;
      }
      pointerFinishedRef.current = true;
      onPointerUpRef.current({ clientX: event.clientX, clientY: event.clientY });
    };
    const cancel = (event: globalThis.PointerEvent) => {
      if (pointerFinishedRef.current || !isInitiatingPlacementPointer(initiatingPointer, event)) {
        return;
      }
      pointerFinishedRef.current = true;
      onCancelRef.current('pointer-cancel');
    };
    window.addEventListener('pointerup', finish, true);
    window.addEventListener('pointercancel', cancel, true);
    onPointerLifecycleReadyRef.current?.();
    return () => {
      window.removeEventListener('pointerup', finish, true);
      window.removeEventListener('pointercancel', cancel, true);
    };
  }, [initiatingPointer, inputMethod]);

  const captureOnFirstMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!initiatingPointer || !isInitiatingPlacementPointer(initiatingPointer, event)) return;
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.setPointerCapture(event.pointerId);
    }
  };

  const finishPointer = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (
      pointerFinishedRef.current ||
      !initiatingPointer ||
      !isInitiatingPlacementPointer(initiatingPointer, event)
    ) {
      return;
    }
    pointerFinishedRef.current = true;
    onPointerUpRef.current({ clientX: event.clientX, clientY: event.clientY });
  };

  const cancelPointer = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (
      pointerFinishedRef.current ||
      !initiatingPointer ||
      !isInitiatingPlacementPointer(initiatingPointer, event)
    ) {
      return;
    }
    pointerFinishedRef.current = true;
    onCancelRef.current('pointer-cancel');
  };

  return (
    <div
      className="variant-placement-layer"
      ref={layerRef}
      role="dialog"
      aria-modal="true"
      aria-label={`${title} 캔버스 배치`}
      aria-describedby="variant-placement-feedback"
      data-input-method={inputMethod}
      tabIndex={inputMethod === 'keyboard' ? 0 : -1}
      onKeyDown={event => {
        if (event.key === 'Escape') {
          event.preventDefault();
          onCancel('escape');
          return;
        }
        if (inputMethod !== 'keyboard') return;
        if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
          event.preventDefault();
          onSelectPreviousTarget();
          return;
        }
        if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
          event.preventDefault();
          onSelectNextTarget();
          return;
        }
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onConfirm();
        }
      }}
      onPointerMove={event => {
        if (!initiatingPointer || !isInitiatingPlacementPointer(initiatingPointer, event)) return;
        captureOnFirstMove(event);
        onPointerMove({ clientX: event.clientX, clientY: event.clientY });
      }}
      onPointerUp={finishPointer}
      onPointerCancel={cancelPointer}
    >
      <div className="variant-placement-layer__scrim" aria-hidden="true" />
      {indicatorRect ? (
        <div
          className="variant-placement-layer__indicator"
          data-compatible={compatible}
          style={indicatorRect}
          aria-hidden="true"
        />
      ) : null}
      <div
        className="variant-placement-layer__ghost variant-placement-layer__tray"
        data-placement-tray="minimized-gallery"
        data-compatible={compatible}
        style={{ transform: `translate(${pointer.x + 16}px, ${pointer.y + 16}px)` }}
        aria-hidden="true"
      >
        <span>배치할 시안</span>
        <strong>{title}</strong>
      </div>
      <div
        className="variant-placement-layer__feedback"
        id="variant-placement-feedback"
        role="status"
        aria-live="polite"
        data-compatible={compatible}
      >
        <strong>{feedback}</strong>
        {inputMethod === 'keyboard' ? (
          <span>
            {targetCount && targetPosition ? `등록 위치 ${targetPosition}/${targetCount} · ` : null}
            방향키로 위치를 선택하고 Enter 또는 Space로 미리보기하거나 Esc로 취소하세요.
          </span>
        ) : (
          <span>포인터를 놓아 미리보기하거나 Esc로 취소하세요.</span>
        )}
      </div>
    </div>
  );
}
