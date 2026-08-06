import { inflateSync } from 'node:zlib';

const PNG_SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const MAX_PERCEPTUAL_HASH_PIXELS = 16_777_216;
const HASH_WIDTH = 9;
const HASH_HEIGHT = 8;

export type PngPerceptualHash = `dhash64:${string}`;

/**
 * Returns a deterministic 64-bit difference hash for common non-interlaced,
 * 8-bit PNG output. Unsupported or malformed payloads return undefined so
 * perceptual analysis never weakens the materializer's existing fail-closed
 * format and path checks.
 */
export function pngPerceptualDHash(bytes: Uint8Array): PngPerceptualHash | undefined {
  try {
    const decoded = decodePng(bytes);
    if (!decoded) return undefined;
    let bits = 0n;
    for (let row = 0; row < HASH_HEIGHT; row += 1) {
      const y =
        decoded.height === 1
          ? 0
          : Math.round((row * (decoded.height - 1)) / (HASH_HEIGHT - 1));
      for (let column = 0; column < HASH_WIDTH - 1; column += 1) {
        const leftX =
          decoded.width === 1
            ? 0
            : Math.round((column * (decoded.width - 1)) / (HASH_WIDTH - 1));
        const rightX =
          decoded.width === 1
            ? 0
            : Math.round(((column + 1) * (decoded.width - 1)) / (HASH_WIDTH - 1));
        bits <<= 1n;
        if (
          luminance(decoded, leftX, y) >
          luminance(decoded, rightX, y)
        ) {
          bits |= 1n;
        }
      }
    }
    return `dhash64:${bits.toString(16).padStart(16, '0')}`;
  } catch {
    return undefined;
  }
}

export function perceptualHashDistance(
  left: PngPerceptualHash,
  right: PngPerceptualHash,
): number {
  let difference =
    BigInt(`0x${left.slice('dhash64:'.length)}`) ^
    BigInt(`0x${right.slice('dhash64:'.length)}`);
  let distance = 0;
  while (difference) {
    distance += Number(difference & 1n);
    difference >>= 1n;
  }
  return distance;
}

interface DecodedPng {
  width: number;
  height: number;
  channels: 1 | 2 | 3 | 4;
  pixels: Buffer;
}

function decodePng(bytes: Uint8Array): DecodedPng | undefined {
  const buffer = Buffer.from(bytes);
  if (
    buffer.byteLength < 33 ||
    !buffer.subarray(0, PNG_SIGNATURE.length).equals(PNG_SIGNATURE)
  ) {
    return undefined;
  }
  let offset = PNG_SIGNATURE.length;
  let width = 0;
  let height = 0;
  let channels: DecodedPng['channels'] | undefined;
  const idat: Buffer[] = [];
  let sawIend = false;

  while (offset + 12 <= buffer.byteLength) {
    const length = buffer.readUInt32BE(offset);
    const typeStart = offset + 4;
    const dataStart = offset + 8;
    const dataEnd = dataStart + length;
    const chunkEnd = dataEnd + 4;
    if (chunkEnd > buffer.byteLength) return undefined;
    const type = buffer.toString('ascii', typeStart, dataStart);
    if (type === 'IHDR') {
      if (length !== 13 || width || height) return undefined;
      width = buffer.readUInt32BE(dataStart);
      height = buffer.readUInt32BE(dataStart + 4);
      const bitDepth = buffer[dataStart + 8];
      const colorType = buffer[dataStart + 9];
      const compression = buffer[dataStart + 10];
      const filter = buffer[dataStart + 11];
      const interlace = buffer[dataStart + 12];
      if (
        bitDepth !== 8 ||
        compression !== 0 ||
        filter !== 0 ||
        interlace !== 0 ||
        width < 1 ||
        height < 1 ||
        width * height > MAX_PERCEPTUAL_HASH_PIXELS
      ) {
        return undefined;
      }
      channels =
        colorType === 0
          ? 1
          : colorType === 4
            ? 2
            : colorType === 2
              ? 3
              : colorType === 6
                ? 4
                : undefined;
      if (!channels) return undefined;
    } else if (type === 'IDAT') {
      if (!width || !height || !channels) return undefined;
      idat.push(buffer.subarray(dataStart, dataEnd));
    } else if (type === 'IEND') {
      sawIend = true;
      break;
    }
    offset = chunkEnd;
  }
  if (!width || !height || !channels || !idat.length || !sawIend) return undefined;

  const stride = width * channels;
  const expectedBytes = height * (stride + 1);
  const filtered = inflateSync(Buffer.concat(idat), {
    maxOutputLength: expectedBytes,
  });
  if (filtered.byteLength !== expectedBytes) return undefined;
  const pixels = Buffer.allocUnsafe(height * stride);
  let sourceOffset = 0;
  for (let y = 0; y < height; y += 1) {
    const filter = filtered[sourceOffset]!;
    sourceOffset += 1;
    const rowOffset = y * stride;
    const previousRowOffset = rowOffset - stride;
    for (let x = 0; x < stride; x += 1) {
      const raw = filtered[sourceOffset + x]!;
      const left = x >= channels ? pixels[rowOffset + x - channels]! : 0;
      const up = y > 0 ? pixels[previousRowOffset + x]! : 0;
      const upperLeft =
        y > 0 && x >= channels ? pixels[previousRowOffset + x - channels]! : 0;
      const reconstructed =
        filter === 0
          ? raw
          : filter === 1
            ? raw + left
            : filter === 2
              ? raw + up
              : filter === 3
                ? raw + Math.floor((left + up) / 2)
                : filter === 4
                  ? raw + paeth(left, up, upperLeft)
                  : Number.NaN;
      if (!Number.isFinite(reconstructed)) return undefined;
      pixels[rowOffset + x] = reconstructed & 0xff;
    }
    sourceOffset += stride;
  }
  return { width, height, channels, pixels };
}

function luminance(image: DecodedPng, x: number, y: number): number {
  const offset = (y * image.width + x) * image.channels;
  const first = image.pixels[offset]!;
  if (image.channels === 1) return first;
  if (image.channels === 2) {
    return compositeOverWhite(first, image.pixels[offset + 1]!);
  }
  const red = first;
  const green = image.pixels[offset + 1]!;
  const blue = image.pixels[offset + 2]!;
  const base = (red * 299 + green * 587 + blue * 114) / 1_000;
  return image.channels === 4
    ? compositeOverWhite(base, image.pixels[offset + 3]!)
    : base;
}

function compositeOverWhite(value: number, alpha: number): number {
  return (value * alpha + 255 * (255 - alpha)) / 255;
}

function paeth(left: number, up: number, upperLeft: number): number {
  const estimate = left + up - upperLeft;
  const leftDistance = Math.abs(estimate - left);
  const upDistance = Math.abs(estimate - up);
  const upperLeftDistance = Math.abs(estimate - upperLeft);
  if (leftDistance <= upDistance && leftDistance <= upperLeftDistance) return left;
  return upDistance <= upperLeftDistance ? up : upperLeft;
}
