import { describe, expect, it } from 'vitest';
import { PromptRunContextRefCompaction } from './prompt-run-context-ref-compaction.js';

describe('PromptRunContextRefCompaction', () => {
  it('returns an immutable context ref snapshot with compaction metadata', () => {
    const ref = { kind: 'attached_file', path: '/tmp/a.md' };
    const refs = [ref];

    const snapshot = PromptRunContextRefCompaction.from(refs).snapshot();

    expect(snapshot.refs).toEqual([ref]);
    expect(snapshot.refs).not.toBe(refs);
    expect(snapshot.compactedKinds).toEqual([]);
  });
});
