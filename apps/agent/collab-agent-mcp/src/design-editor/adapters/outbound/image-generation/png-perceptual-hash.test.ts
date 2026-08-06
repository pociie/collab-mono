import { deflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import {
  perceptualHashDistance,
  pngPerceptualDHash,
} from './png-perceptual-hash.js';

describe('PNG perceptual difference hash', () => {
  it('is stable across palette shifts that preserve structure', () => {
    const first = pngPerceptualDHash(
      rgbPng(18, 8, (x, y) => [x * 10, y * 12, 40]),
    );
    const paletteShift = pngPerceptualDHash(
      rgbPng(18, 8, (x, y) => [x * 10 + 20, y * 12 + 10, 80]),
    );
    expect(first).toMatch(/^dhash64:[a-f0-9]{16}$/u);
    expect(paletteShift).toMatch(/^dhash64:[a-f0-9]{16}$/u);
    expect(perceptualHashDistance(first!, paletteShift!)).toBeLessThanOrEqual(6);
  });

  it('distinguishes reversed spatial structure', () => {
    const ascending = pngPerceptualDHash(
      rgbPng(18, 8, x => [x * 12, x * 12, x * 12]),
    );
    const descending = pngPerceptualDHash(
      rgbPng(18, 8, x => [255 - x * 12, 255 - x * 12, 255 - x * 12]),
    );
    expect(perceptualHashDistance(ascending!, descending!)).toBeGreaterThan(40);
  });

  it('declines unsupported interlaced PNGs instead of guessing', () => {
    const png = rgbPng(18, 8, x => [x, x, x]);
    png[28] = 1;
    expect(pngPerceptualDHash(png)).toBeUndefined();
  });
});

function rgbPng(
  width: number,
  height: number,
  pixel: (x: number, y: number) => [number, number, number],
): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  const rows = Buffer.alloc(height * (1 + width * 3));
  for (let y = 0; y < height; y += 1) {
    const row = y * (1 + width * 3);
    rows[row] = 0;
    for (let x = 0; x < width; x += 1) {
      const [red, green, blue] = pixel(x, y);
      rows[row + 1 + x * 3] = red;
      rows[row + 2 + x * 3] = green;
      rows[row + 3 + x * 3] = blue;
    }
  }
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(rows)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function chunk(type: string, data: Buffer): Buffer {
  const chunk = Buffer.alloc(12 + data.length);
  chunk.writeUInt32BE(data.length, 0);
  chunk.write(type, 4, 'ascii');
  data.copy(chunk, 8);
  return chunk;
}
