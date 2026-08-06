export async function readStablePlacementSnapshot<
  Snapshot extends { layoutContextRevision: number },
>(input: {
  read(): Promise<Snapshot | null>;
  waitForLayout(): Promise<void>;
  maxReads?: number;
}): Promise<Snapshot | null> {
  const maxReads = input.maxReads ?? 4;
  if (!Number.isSafeInteger(maxReads) || maxReads < 2) {
    throw new Error('placement snapshot stability requires at least two reads');
  }

  let previousRevision: number | undefined;
  for (let readCount = 0; readCount < maxReads; readCount += 1) {
    const snapshot = await input.read();
    if (!snapshot) return null;
    if (previousRevision !== undefined && snapshot.layoutContextRevision === previousRevision) {
      return snapshot;
    }
    previousRevision = snapshot.layoutContextRevision;
    if (readCount + 1 < maxReads) {
      await input.waitForLayout();
    }
  }
  return null;
}

export function waitForBrowserLayout(): Promise<void> {
  if (typeof requestAnimationFrame !== 'function') return Promise.resolve();
  return new Promise(resolve => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => resolve());
    });
  });
}
