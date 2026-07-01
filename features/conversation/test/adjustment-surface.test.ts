import { describe, expect, it } from 'vitest';
import {
  adjustmentSurfaceFromSnapshot,
  formCompleted,
  isBlocking,
  optionChosen,
  requiresInput,
  requiresSelection,
  SingleSelectAdjustmentSurface,
  FormAdjustmentSurface,
} from '../domain/execution/adjustment-surface.js';
import type { AdjustmentSurfaceSnapshot, CoordinationKind } from '../domain/execution/adjustment-surface.js';

const snapshot = (
  kind: CoordinationKind,
  overrides: Partial<AdjustmentSurfaceSnapshot> = {},
): AdjustmentSurfaceSnapshot => ({
  id: `surface-${kind}`,
  executionId: 'exec-1',
  stepId: 'step-1',
  question: '어떻게 진행할까요?',
  kind,
  blocking: true,
  requestedAt: new Date('2026-01-01T00:00:00.000Z'),
  ...overrides,
});

describe('AdjustmentSurface polymorphic domain objects', () => {
  it.each([
    ['single_select', true, false],
    ['visual_select', true, false],
    ['code_direction', true, false],
    ['qa_review', false, true],
    ['form', false, true],
  ] as const)(
    '%s exposes its own selection/input requirements',
    (kind, selectionRequired, inputRequired) => {
      const surface = adjustmentSurfaceFromSnapshot(snapshot(kind));
      const requirement = surface.responseRequirement();

      expect(surface.requiresSelection()).toBe(selectionRequired);
      expect(surface.requiresInput()).toBe(inputRequired);
      expect(requiresSelection(surface)).toBe(selectionRequired);
      expect(requiresInput(surface)).toBe(inputRequired);
      expect(requirement.requiresSelection()).toBe(selectionRequired);
      expect(requirement.requiresInput()).toBe(inputRequired);
      expect(requirement.toSnapshot()).toEqual({
        surfaceId: `surface-${kind}`,
        kind,
        blocking: true,
        requiredResponse: selectionRequired ? 'selection' : 'input',
      });
    },
  );

  it('keeps blocking behavior on the surface object', () => {
    const blocking = new SingleSelectAdjustmentSurface(snapshot('single_select', { blocking: true }));
    const nonBlocking = new FormAdjustmentSurface(snapshot('form', { blocking: false }));

    expect(blocking.isBlocking()).toBe(true);
    expect(blocking.responseRequirement().isBlocking()).toBe(true);
    expect(isBlocking(blocking)).toBe(true);
    expect(nonBlocking.isBlocking()).toBe(false);
    expect(nonBlocking.responseRequirement().isBlocking()).toBe(false);
    expect(isBlocking(nonBlocking)).toBe(false);
  });

  it('returns defensive snapshots instead of mutable internal state', () => {
    const requestedAt = new Date('2026-01-01T00:00:00.000Z');
    const surface = adjustmentSurfaceFromSnapshot(snapshot('single_select', {
      options: [{ id: 'a', label: 'A' }],
      requestedAt,
    }));

    const firstSnapshot = surface.toSnapshot();
    firstSnapshot.options?.push({ id: 'b', label: 'B' });
    firstSnapshot.requestedAt.setUTCFullYear(2030);

    expect(surface.toSnapshot().options).toEqual([{ id: 'a', label: 'A' }]);
    expect(surface.toSnapshot().requestedAt.toISOString()).toBe('2026-01-01T00:00:00.000Z');
  });
});

describe('AdjustmentResponse factories', () => {
  it('creates option selection responses', () => {
    expect(optionChosen('option-1')).toEqual({
      kind: 'option_selected',
      optionId: 'option-1',
    });
  });

  it('creates form completion responses', () => {
    expect(formCompleted({ direction: 'compact' })).toEqual({
      kind: 'form_submitted',
      answers: { direction: 'compact' },
    });
  });
});
