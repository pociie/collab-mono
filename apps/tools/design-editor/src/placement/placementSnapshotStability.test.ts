import { describe, expect, it, vi } from 'vitest';
import { readStablePlacementSnapshot } from './placementSnapshotStability';

describe('placement snapshot stability', () => {
  it('returns only after two consecutive reads observe one layout revision', async () => {
    const revisions = [4, 5, 5];
    const waitForLayout = vi.fn(async () => undefined);
    const result = await readStablePlacementSnapshot({
      read: async () => ({ layoutContextRevision: revisions.shift() ?? 99 }),
      waitForLayout,
    });

    expect(result).toEqual({ layoutContextRevision: 5 });
    expect(waitForLayout).toHaveBeenCalledTimes(2);
  });

  it('fails closed when the layout never converges inside the bounded reads', async () => {
    const revisions = [4, 5, 6, 7];
    const result = await readStablePlacementSnapshot({
      read: async () => ({ layoutContextRevision: revisions.shift() ?? 99 }),
      waitForLayout: async () => undefined,
      maxReads: 4,
    });

    expect(result).toBeNull();
  });

  it('fails closed immediately when the host cannot provide a snapshot', async () => {
    const waitForLayout = vi.fn(async () => undefined);
    const result = await readStablePlacementSnapshot({
      read: async () => null,
      waitForLayout,
    });

    expect(result).toBeNull();
    expect(waitForLayout).not.toHaveBeenCalled();
  });

  it('rejects a configuration that cannot prove consecutive stability', async () => {
    await expect(
      readStablePlacementSnapshot({
        read: async () => ({ layoutContextRevision: 1 }),
        waitForLayout: async () => undefined,
        maxReads: 1,
      }),
    ).rejects.toThrow('at least two reads');
  });
});
