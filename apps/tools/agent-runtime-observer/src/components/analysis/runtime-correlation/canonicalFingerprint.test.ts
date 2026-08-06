import { describe, expect, it } from 'vitest';
import {
  canonicalFingerprint,
  canonicalStringify,
  sha256Fingerprint,
} from './canonicalFingerprint';

describe('canonical fingerprint', () => {
  it('sorts object keys and produces a stable algorithm-qualified hash', () => {
    expect(canonicalStringify({ z: 1, a: ['값', true] })).toBe('{"a":["값",true],"z":1}');
    expect(canonicalFingerprint({ z: 1, a: ['값', true] })).toBe(
      canonicalFingerprint({ a: ['값', true], z: 1 }),
    );
    expect(canonicalFingerprint({ z: 1 })).toBe(
      'sha256:9d80fd5b8b1e66e0eb1a8f15644749bbdcb6304691b9d3de20aa4010cdac2bc1',
    );
  });

  it('hashes an exact raw canonical key without JSON string quoting', () => {
    expect(sha256Fingerprint('abc')).toBe(
      'sha256:ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    );
    expect(sha256Fingerprint('abc')).not.toBe(canonicalFingerprint('abc'));
  });

  it('rejects non-finite, undefined, and cyclic values', () => {
    expect(() => canonicalFingerprint({ value: Number.NaN })).toThrow('finite numbers');
    expect(() => canonicalFingerprint({ value: undefined })).toThrow('undefined object');
    const cyclic: { self?: unknown } = {};
    cyclic.self = cyclic;
    expect(() => canonicalFingerprint(cyclic)).toThrow('cyclic values');
  });
});
