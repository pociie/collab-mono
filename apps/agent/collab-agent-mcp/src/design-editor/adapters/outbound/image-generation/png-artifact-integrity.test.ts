import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { verifyPngArtifactIntegrity } from './png-artifact-integrity.js';

const PNG_1X1 = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
  'base64',
);
const PNG_1X1_HASH = `sha256:${createHash('sha256').update(PNG_1X1).digest('hex')}`;

describe('PNG artifact integrity', () => {
  it('verifies the actual signature, IHDR dimensions, MIME, and SHA-256 bytes', () => {
    expect(
      verifyPngArtifactIntegrity(PNG_1X1, {
        mimeType: 'image/png',
        width: 1,
        height: 1,
        contentHash: PNG_1X1_HASH,
      }),
    ).toEqual({
      mimeType: 'image/png',
      width: 1,
      height: 1,
      contentHash: PNG_1X1_HASH,
      byteLength: PNG_1X1.byteLength,
    });
  });

  it.each([
    ['MIME', { mimeType: 'image/jpeg' }],
    ['dimension', { width: 2 }],
    ['content hash', { contentHash: `sha256:${'a'.repeat(64)}` }],
  ])('rejects %s metadata drift', (_label, override) => {
    expect(() =>
      verifyPngArtifactIntegrity(PNG_1X1, {
        mimeType: 'image/png',
        width: 1,
        height: 1,
        contentHash: PNG_1X1_HASH,
        ...override,
      }),
    ).toThrow(/mismatch/u);
  });

  it('rejects a non-PNG payload even when its metadata hash matches', () => {
    const bytes = Buffer.from('not-a-png');
    expect(() =>
      verifyPngArtifactIntegrity(bytes, {
        mimeType: 'image/png',
        width: 1,
        height: 1,
        contentHash: `sha256:${createHash('sha256').update(bytes).digest('hex')}`,
      }),
    ).toThrow(/PNG/u);
  });
});
