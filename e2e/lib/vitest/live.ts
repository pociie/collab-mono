export function liveEnabled(kind: 'rag' | 'chat' | 'all'): boolean {
  const values = [
    process.env.COLLAB_E2E_LIVE,
    kind === 'rag' ? process.env.COLLAB_E2E_LIVE_RAG : undefined,
    kind === 'chat' ? process.env.COLLAB_E2E_LIVE_CHAT : undefined,
  ];
  return values.some(value => ['1', 'true', 'yes', 'on'].includes(String(value ?? '').toLowerCase()));
}

export function liveDescribeName(name: string, kind: 'rag' | 'chat' | 'all'): string {
  return liveEnabled(kind) ? name : `${name} (set COLLAB_E2E_LIVE=1 to run)`;
}
