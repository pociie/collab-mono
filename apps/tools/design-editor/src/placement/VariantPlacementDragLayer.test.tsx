import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { VariantPlacementDragLayer } from './VariantPlacementDragLayer';
import type { PlacementPointerOrigin } from './pointerPlacementLifecycle';

let host: HTMLDivElement;
let root: Root;

beforeEach(() => {
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});

afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
});

describe('VariantPlacementDragLayer keyboard placement', () => {
  it('cycles registered targets, confirms without a pointer, and preserves escape cancellation', async () => {
    const onSelectPreviousTarget = vi.fn();
    const onSelectNextTarget = vi.fn();
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    await act(async () => {
      root.render(
        <VariantPlacementDragLayer
          title="Grid focus"
          inputMethod="keyboard"
          pointer={{ x: 0, y: 0 }}
          feedback="Grid focus를 등록 위치 1에 미리볼 수 있습니다."
          compatible
          targetPosition={1}
          targetCount={2}
          onPointerMove={() => undefined}
          onPointerUp={() => undefined}
          onSelectPreviousTarget={onSelectPreviousTarget}
          onSelectNextTarget={onSelectNextTarget}
          onConfirm={onConfirm}
          onCancel={onCancel}
        />,
      );
    });

    const layer = host.querySelector<HTMLElement>('.variant-placement-layer');
    expect(layer).toBe(document.activeElement);
    expect(layer?.textContent).toContain('등록 위치 1/2');
    expect(layer?.textContent).toContain('방향키로 위치를 선택');

    await press(layer, 'ArrowLeft');
    await press(layer, 'ArrowDown');
    await press(layer, 'Enter');
    await press(layer, ' ');
    await press(layer, 'Escape');

    expect(onSelectPreviousTarget).toHaveBeenCalledTimes(1);
    expect(onSelectNextTarget).toHaveBeenCalledTimes(1);
    expect(onConfirm).toHaveBeenCalledTimes(2);
    expect(onCancel).toHaveBeenCalledWith('escape');
  });

  it('does not turn Enter into an implicit drop for a pointer placement', async () => {
    const onConfirm = vi.fn();
    await act(async () => {
      root.render(
        <VariantPlacementDragLayer
          title="Grid focus"
          inputMethod="pointer"
          pointer={{ x: 20, y: 30 }}
          initiatingPointer={pointerOrigin()}
          feedback="캔버스의 호환 위치로 드래그하세요."
          compatible={false}
          onPointerMove={() => undefined}
          onPointerUp={() => undefined}
          onSelectPreviousTarget={() => undefined}
          onSelectNextTarget={() => undefined}
          onConfirm={onConfirm}
          onCancel={() => undefined}
        />,
      );
    });

    const layer = host.querySelector<HTMLElement>('.variant-placement-layer');
    await press(layer, 'Enter');
    expect(onConfirm).not.toHaveBeenCalled();
    expect(layer?.textContent).toContain('포인터를 놓아 미리보기');
  });

  it('finishes a pointer placement from the window capture lane exactly once', async () => {
    const onPointerUp = vi.fn();
    const onPointerLifecycleReady = vi.fn();
    await act(async () => {
      root.render(
        <VariantPlacementDragLayer
          title="Grid focus"
          inputMethod="pointer"
          pointer={{ x: 20, y: 30 }}
          initiatingPointer={pointerOrigin()}
          feedback="이 위치에 미리볼 수 있습니다."
          compatible
          onPointerMove={() => undefined}
          onPointerUp={onPointerUp}
          onPointerLifecycleReady={onPointerLifecycleReady}
          onSelectPreviousTarget={() => undefined}
          onSelectNextTarget={() => undefined}
          onConfirm={() => undefined}
          onCancel={() => undefined}
        />,
      );
    });

    const layer = host.querySelector<HTMLElement>('.variant-placement-layer');
    await act(async () => {
      dispatchPointer(layer, 'pointerup', {
        pointerId: 22,
        pointerType: 'touch',
        isPrimary: false,
        clientX: 120,
        clientY: 140,
      });
      dispatchPointer(layer, 'pointerup', {
        pointerId: 21,
        pointerType: 'touch',
        isPrimary: true,
        clientX: 240,
        clientY: 360,
      });
      dispatchPointer(window, 'pointerup', {
        pointerId: 21,
        pointerType: 'touch',
        isPrimary: true,
        clientX: 240,
        clientY: 360,
      });
    });

    expect(onPointerLifecycleReady).toHaveBeenCalledTimes(1);
    expect(onPointerUp).toHaveBeenCalledTimes(1);
    expect(onPointerUp).toHaveBeenCalledWith({ clientX: 240, clientY: 360 });
  });
});

async function press(element: HTMLElement | null, key: string) {
  expect(element).not.toBeNull();
  await act(async () => {
    element?.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
  });
}

function pointerOrigin(): PlacementPointerOrigin {
  return {
    pointerId: 21,
    pointerType: 'touch',
    isPrimary: true,
    clientX: 20,
    clientY: 30,
  };
}

function dispatchPointer(
  target: EventTarget | null,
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
  target?.dispatchEvent(event);
}
