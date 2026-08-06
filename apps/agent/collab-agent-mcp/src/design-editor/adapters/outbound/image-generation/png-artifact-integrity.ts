import { createHash } from 'node:crypto';

const PNG_SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const PNG_IHDR_LENGTH = 13;
const PNG_IHDR_TYPE_OFFSET = 12;
const PNG_WIDTH_OFFSET = 16;
const PNG_HEIGHT_OFFSET = 20;
const PNG_MINIMUM_IHDR_BYTES = 33;

export interface PngArtifactIntegrityExpectation {
  mimeType: string;
  width: number;
  height: number;
  contentHash: string;
}

export interface VerifiedPngArtifactIntegrity {
  mimeType: 'image/png';
  width: number;
  height: number;
  contentHash: `sha256:${string}`;
  byteLength: number;
}

export function verifyPngArtifactIntegrity(
  bytes: Uint8Array,
  expected: PngArtifactIntegrityExpectation,
): VerifiedPngArtifactIntegrity {
  if (expected.mimeType !== 'image/png') {
    throw new Error(
      `image artifact MIME mismatch: expected image/png metadata, received ${expected.mimeType}`,
    );
  }
  if (bytes.byteLength < PNG_MINIMUM_IHDR_BYTES) {
    throw new Error('image artifact is too short to contain a PNG IHDR chunk');
  }
  const buffer = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (!buffer.subarray(0, PNG_SIGNATURE.byteLength).equals(PNG_SIGNATURE)) {
    throw new Error('image artifact PNG signature mismatch');
  }
  if (
    buffer.readUInt32BE(8) !== PNG_IHDR_LENGTH ||
    buffer.toString('ascii', PNG_IHDR_TYPE_OFFSET, PNG_IHDR_TYPE_OFFSET + 4) !== 'IHDR'
  ) {
    throw new Error('image artifact PNG IHDR chunk is malformed');
  }
  const width = buffer.readUInt32BE(PNG_WIDTH_OFFSET);
  const height = buffer.readUInt32BE(PNG_HEIGHT_OFFSET);
  if (width < 1 || height < 1) {
    throw new Error('image artifact PNG dimensions must be positive');
  }
  if (width !== expected.width || height !== expected.height) {
    throw new Error(
      `image artifact dimension mismatch: metadata=${expected.width}x${expected.height}, bytes=${width}x${height}`,
    );
  }
  if (!/^sha256:[a-f0-9]{64}$/u.test(expected.contentHash)) {
    throw new Error('image artifact content hash metadata is malformed');
  }
  const contentHash =
    `sha256:${createHash('sha256').update(buffer).digest('hex')}` as `sha256:${string}`;
  if (contentHash !== expected.contentHash) {
    throw new Error(
      `image artifact content hash mismatch: metadata=${expected.contentHash}, bytes=${contentHash}`,
    );
  }
  return {
    mimeType: 'image/png',
    width,
    height,
    contentHash,
    byteLength: buffer.byteLength,
  };
}
