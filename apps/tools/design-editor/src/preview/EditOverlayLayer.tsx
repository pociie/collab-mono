import { useEffect, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import type { PreviewRect } from './previewMessages';
import type {
  EditElementMove,
  EditElementReplacement,
  EditElementSize,
} from './editElementOperations';

type EditOverlayDragKind = 'move' | 'resize-right' | 'resize-bottom' | 'resize-corner';
type EditReplaceMode = 'image';
type EditReplacementAvailability = Record<
  EditReplaceMode,
  {
    enabled: boolean;
    reason?: string;
  }
>;

type EditableOverlayRect = Pick<PreviewRect, 'top' | 'left' | 'width' | 'height'>;

type EditOverlayLayerProps = {
  label: string;
  rect: EditableOverlayRect;
  replacementAvailability?: Partial<EditReplacementAvailability>;
  scale: number;
  onDeleteProposal(): void;
  onDeletePreview(): void;
  onImageReplacePreview(replacement: EditElementReplacement): void;
  onMoveCommit(move: EditElementMove): void;
  onResetPreview(): void;
  onResizeCommit(size: Required<EditElementSize>): void;
};

const MIN_EDIT_WIDTH = 24;
const MIN_EDIT_HEIGHT = 18;

export function EditOverlayLayer({
  label,
  onDeleteProposal,
  onDeletePreview,
  onImageReplacePreview,
  onMoveCommit,
  onResetPreview,
  onResizeCommit,
  rect,
  replacementAvailability,
  scale,
}: EditOverlayLayerProps) {
  const [draftRect, setDraftRect] = useState<EditableOverlayRect | null>(null);
  const [replaceMode, setReplaceMode] = useState<EditReplaceMode | null>(null);
  const [replacementValue, setReplacementValue] = useState('');
  const dragRef = useRef<{
    kind: EditOverlayDragKind;
    pointerX: number;
    pointerY: number;
    rect: EditableOverlayRect;
    nextRect: EditableOverlayRect;
  } | null>(null);
  const visibleRect = draftRect ?? rect;
  const availability = replacementAvailabilityFor(replacementAvailability);

  useEffect(() => {
    setDraftRect(null);
    dragRef.current = null;
  }, [rect.top, rect.left, rect.width, rect.height]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      onResetPreview();
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onResetPreview]);

  const startDrag = (event: ReactPointerEvent, kind: EditOverlayDragKind) => {
    event.preventDefault();
    event.stopPropagation();

    const startRect = draftRect ?? rect;
    dragRef.current = {
      kind,
      pointerX: event.clientX,
      pointerY: event.clientY,
      rect: startRect,
      nextRect: startRect,
    };
    setDraftRect(startRect);

    const onPointerMove = (moveEvent: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag) return;

      const deltaX = (moveEvent.clientX - drag.pointerX) / scale;
      const deltaY = (moveEvent.clientY - drag.pointerY) / scale;
      const nextRect = nextEditableRect(drag.kind, drag.rect, deltaX, deltaY);
      drag.nextRect = nextRect;
      setDraftRect(nextRect);
    };

    const onPointerUp = () => {
      const drag = dragRef.current;
      dragRef.current = null;
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      if (!drag) return;

      setDraftRect(null);
      if (drag.kind === 'move') {
        onMoveCommit({
          x: drag.nextRect.left - drag.rect.left,
          y: drag.nextRect.top - drag.rect.top,
        });
        return;
      }

      onResizeCommit({
        width: drag.nextRect.width,
        height: drag.nextRect.height,
      });
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
  };

  const submitReplacement = () => {
    const value = replacementValue.trim();
    if (!replaceMode || !value) return;
    onImageReplacePreview({ value });
    setReplaceMode(null);
    setReplacementValue('');
  };

  const openReplaceMode = (mode: EditReplaceMode) => {
    if (!availability[mode].enabled) return;
    setReplaceMode(current => (current === mode ? null : mode));
    setReplacementValue('');
  };

  return (
    <div
      className="preview-edit-overlay"
      style={{
        top: visibleRect.top,
        left: visibleRect.left,
        width: visibleRect.width,
        height: visibleRect.height,
      }}
      onPointerDown={event => {
        if (event.target !== event.currentTarget) return;
        startDrag(event, 'move');
      }}
    >
      <div className="preview-edit-toolbar" onPointerDown={event => event.stopPropagation()}>
        <span>{label}</span>
        <button type="button" onClick={onResetPreview}>
          초기화
        </button>
        <button type="button" onClick={onDeletePreview}>
          숨김
        </button>
        <button type="button" onClick={onDeleteProposal}>
          삭제 제안
        </button>
        <button
          type="button"
          aria-pressed={replaceMode === 'image'}
          disabled={!availability.image.enabled}
          title={availability.image.reason}
          onClick={() => openReplaceMode('image')}
        >
          이미지
        </button>
      </div>
      {replaceMode ? (
        <form
          className="preview-edit-replace-popover"
          onPointerDown={event => event.stopPropagation()}
          onSubmit={event => {
            event.preventDefault();
            submitReplacement();
          }}
        >
          <input
            aria-label={replacementInputLabel(label, replaceMode)}
            value={replacementValue}
            onChange={event => setReplacementValue(event.target.value)}
            placeholder={replacementInputPlaceholder(replaceMode)}
          />
          <button type="submit" disabled={!replacementValue.trim()}>
            적용
          </button>
        </form>
      ) : null}
      <button
        type="button"
        className="preview-edit-resize-handle preview-edit-resize-handle-right"
        aria-label={`${label} 너비 조절`}
        onPointerDown={event => startDrag(event, 'resize-right')}
      />
      <button
        type="button"
        className="preview-edit-resize-handle preview-edit-resize-handle-bottom"
        aria-label={`${label} 높이 조절`}
        onPointerDown={event => startDrag(event, 'resize-bottom')}
      />
      <button
        type="button"
        className="preview-edit-resize-handle preview-edit-resize-handle-corner"
        aria-label={`${label} 크기 조절`}
        onPointerDown={event => startDrag(event, 'resize-corner')}
      />
    </div>
  );
}

function replacementAvailabilityFor(
  replacementAvailability?: Partial<EditReplacementAvailability>,
): EditReplacementAvailability {
  return {
    image: replacementAvailability?.image ?? { enabled: true },
  };
}

function nextEditableRect(
  kind: EditOverlayDragKind,
  rect: EditableOverlayRect,
  deltaX: number,
  deltaY: number,
): EditableOverlayRect {
  if (kind === 'move') {
    return {
      ...rect,
      left: rect.left + deltaX,
      top: rect.top + deltaY,
    };
  }

  return {
    ...rect,
    width: kind === 'resize-bottom' ? rect.width : Math.max(MIN_EDIT_WIDTH, rect.width + deltaX),
    height: kind === 'resize-right' ? rect.height : Math.max(MIN_EDIT_HEIGHT, rect.height + deltaY),
  };
}

function replacementInputLabel(label: string, _mode: EditReplaceMode) {
  return `${label} 이미지 URL 대체`;
}

function replacementInputPlaceholder(_mode: EditReplaceMode) {
  return '이미지 URL';
}
