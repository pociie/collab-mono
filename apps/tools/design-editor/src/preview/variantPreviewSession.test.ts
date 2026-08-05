import { describe, expect, it, vi } from 'vitest';
import type { PreviewOperation } from './previewMessages';
import { applyAtomicPreviewGroup, validatePreviewOperationGroup } from './variantPreviewSession';

describe('variant preview session', () => {
  it('applies a valid group serially', async () => {
    const order: string[] = [];
    const result = await applyAtomicPreviewGroup({
      operations: [operation('a', '--a'), operation('b', '--b')],
      apply: async item => {
        order.push(item.id);
        return { ok: true };
      },
      reset: async () => ({ ok: true }),
    });
    expect(result).toEqual({ ok: true, operationIds: ['a', 'b'] });
    expect(order).toEqual(['a', 'b']);
  });

  it('compensates successful operations in reverse when a sibling fails', async () => {
    const reset = vi.fn(async () => ({ ok: true }));
    const result = await applyAtomicPreviewGroup({
      operations: [operation('a', '--a'), operation('b', '--b')],
      apply: async item => (item.id === 'b' ? { ok: false, error: 'blocked' } : { ok: true }),
      reset,
    });
    expect(result).toEqual({
      ok: false,
      operationIds: [],
      error: 'blocked',
      rollbackStatus: 'performed',
      dirtyBaseline: false,
    });
    expect(reset).toHaveBeenCalledWith(['a']);
  });

  it('rejects duplicate IDs and target addresses before applying', () => {
    expect(
      validatePreviewOperationGroup([operation('same', '--a'), operation('same', '--b')]),
    ).toMatchObject({ ok: false });
    expect(
      validatePreviewOperationGroup([operation('a', '--same'), operation('b', '--same')]),
    ).toMatchObject({ ok: false });
  });

  it('does not reset unrelated operation IDs', async () => {
    const reset = vi.fn(async () => ({ ok: true }));
    await applyAtomicPreviewGroup({
      operations: [operation('modal-a', '--a'), operation('modal-b', '--b')],
      apply: async item => (item.id === 'modal-b' ? { ok: false, error: 'failed' } : { ok: true }),
      reset,
    });
    expect(reset).toHaveBeenCalledTimes(1);
    expect(reset).toHaveBeenCalledWith(['modal-a']);
    expect(reset).not.toHaveBeenCalledWith(expect.arrayContaining(['edit-unrelated']));
  });

  it('compensates once when apply throws and returns a structured clean-baseline result', async () => {
    const reset = vi.fn(async () => ({ ok: true }));
    const result = await applyAtomicPreviewGroup({
      operations: [operation('a', '--a'), operation('b', '--b')],
      apply: async item => {
        if (item.id === 'b') throw new Error('provider bridge threw');
        return { ok: true };
      },
      reset,
    });

    expect(reset).toHaveBeenCalledOnce();
    expect(reset).toHaveBeenCalledWith(['a']);
    expect(result).toMatchObject({
      ok: false,
      error: 'provider bridge threw',
      rollbackStatus: 'performed',
      dirtyBaseline: false,
    });
  });

  it('reports a dirty baseline without attempting compensation twice', async () => {
    const reset = vi.fn(async () => ({ ok: false, error: 'reset unavailable' }));
    const result = await applyAtomicPreviewGroup({
      operations: [operation('a', '--a'), operation('b', '--b')],
      apply: async item => (item.id === 'b' ? { ok: false, error: 'apply blocked' } : { ok: true }),
      reset,
    });

    expect(reset).toHaveBeenCalledOnce();
    expect(result).toMatchObject({
      ok: false,
      rollbackStatus: 'failed',
      dirtyBaseline: true,
    });
    expect(result.error).toContain('reset unavailable');
  });
});

function operation(id: string, property: string): PreviewOperation {
  return {
    id,
    kind: 'css-variable',
    nodeId: 'module-priority-table',
    selector: "[data-component='module-priority-table']",
    property,
    value: '1',
  };
}
