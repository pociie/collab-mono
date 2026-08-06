import { describe, expect, it } from 'vitest';
import { sessionProjectionSegment } from './session-artifact-filename.js';

describe('sessionProjectionSegment', () => {
  it('encodes path separators and traversal segments', () => {
    expect(sessionProjectionSegment('../session/a')).toBe('%2E%2E%2Fsession%2Fa');
  });
});
