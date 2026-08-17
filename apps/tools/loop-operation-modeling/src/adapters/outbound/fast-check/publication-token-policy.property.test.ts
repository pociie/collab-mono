import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import path from 'node:path';

import fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import {
  ComposedRuntimeTokenPolicy,
  runtimeHandlePrefixes,
  type RuntimeTokenClassification,
} from '../../../domain/publication-token-policy.js';

const propertyRuns = 240;
const connectedSuffixSeed = 40001;
const opaqueTailSeed = 40002;
const connectedSuffixPath = process.env.FAST_CHECK_CONNECTED_SUFFIX_PATH;
const opaqueTailPath = process.env.FAST_CHECK_OPAQUE_TAIL_PATH;
const fixturePath = path.resolve(
  import.meta.dirname,
  '../../../../test-fixtures/unicode-composed-token-regressions.json',
);
const repositoryRoot = path.resolve(import.meta.dirname, '../../../../../../../');
const heldCheckerPath = path.join(
  repositoryRoot,
  'artifacts/loop-architecture/package/six-mode-offline-evaluation-contract/scripts/check_six_mode_offline_evaluation.cjs',
);
const heldExamplePath = path.join(
  repositoryRoot,
  'artifacts/loop-architecture/package/six-mode-offline-evaluation-contract/examples/six-mode-offline-evaluation.example.json',
);

interface RegressionFixture {
  readonly schemaVersion: 'unicode-composed-token-regressions/v1';
  readonly profileRevision: 'unicode-connection/v1';
  readonly sanitizedOnly: true;
  readonly examples: readonly {
    readonly id: string;
    readonly value: string;
    readonly expected: RuntimeTokenClassification;
  }[];
}

interface HeldFinding {
  readonly id: string;
}

interface HeldChecker {
  checkEvaluation(record: unknown): HeldFinding[];
  computedDigest(record: unknown): string;
}

const loadRegressionFixture = (): RegressionFixture =>
  structuredClone(JSON.parse(readFileSync(fixturePath, 'utf8')) as RegressionFixture);

const hexadecimalCharacter = fc.constantFrom(...'0123456789abcdef');
const compactCore = fc
  .array(hexadecimalCharacter, { minLength: 12, maxLength: 48 })
  .map(characters => characters.join(''));
const uuidCore = fc
  .tuple(
    fc.array(hexadecimalCharacter, { minLength: 8, maxLength: 8 }),
    fc.array(hexadecimalCharacter, { minLength: 4, maxLength: 4 }),
    fc.array(hexadecimalCharacter, { minLength: 4, maxLength: 4 }),
    fc.array(hexadecimalCharacter, { minLength: 4, maxLength: 4 }),
    fc.array(hexadecimalCharacter, { minLength: 12, maxLength: 12 }),
  )
  .map(parts => parts.map(characters => characters.join('')).join('-'));
const handleCore = fc.oneof(compactCore, uuidCore);
const prefix = fc.constantFrom(...runtimeHandlePrefixes);
const connectedCharacter = fc.constantFrom(
  'm',
  'é',
  '한',
  '\u0301',
  '٥',
  'Ⅷ',
  '½',
  '_',
  '‿',
  '⁀',
  '＿',
  '𐐀',
);
const hardTail = fc.constantFrom('', '-', '- ', '-.', '-,', '-，', '-/', '-🙂');

describe('fast-check publication-token adapter', () => {
  const policy = new ComposedRuntimeTokenPolicy();

  it('property unicode-connected-suffix-v1 keeps every selected category compatible', () => {
    fc.assert(
      fc.property(prefix, handleCore, connectedCharacter, (handlePrefix, core, character) => {
        const decision = policy.classify(`${handlePrefix}_${core}-${character}`).snapshot();
        expect(decision).toMatchObject({
          classification: 'connected_vocabulary',
          boundary: 'connected_suffix',
          prohibited: false,
        });
      }),
      {
        seed: connectedSuffixSeed,
        numRuns: propertyRuns,
        verbose: true,
        ...(connectedSuffixPath ? { path: connectedSuffixPath } : {}),
      },
    );
  });

  it('property opaque-runtime-tail-v1 retains terminal and hard-tail privacy', () => {
    fc.assert(
      fc.property(prefix, handleCore, hardTail, (handlePrefix, core, tail) => {
        const decision = policy.classify(`${handlePrefix}_${core}${tail}`).snapshot();
        expect(decision).toMatchObject({
          classification: 'opaque_runtime_handle',
          prohibited: true,
        });
      }),
      {
        seed: opaqueTailSeed,
        numRuns: propertyRuns,
        verbose: true,
        ...(opaqueTailPath ? { path: opaqueTailPath } : {}),
      },
    );
  });

  it('replays immutable sanitized fixed regressions before generated expansion', () => {
    const first = loadRegressionFixture();
    const second = loadRegressionFixture();
    expect(first).not.toBe(second);
    expect(first.schemaVersion).toBe('unicode-composed-token-regressions/v1');
    expect(first.profileRevision).toBe('unicode-connection/v1');
    expect(first.sanitizedOnly).toBe(true);
    for (const example of first.examples) {
      expect(policy.classify(example.value).classification, example.id).toBe(example.expected);
    }
    const mutableCopy = first as unknown as { examples: { id: string }[] };
    mutableCopy.examples[0].id = 'mutated-copy';
    expect(second.examples[0]?.id).toBe('unicode-letter-after-hyphen');
  });
});

describe('held six-mode checker comparison adapter', () => {
  const require = createRequire(import.meta.url);
  const heldChecker = require(heldCheckerPath) as HeldChecker;
  const policy = new ComposedRuntimeTokenPolicy();

  const heldFindingIds = (value: string): string[] => {
    const record = structuredClone(JSON.parse(readFileSync(heldExamplePath, 'utf8'))) as {
      metrics: { limitations: string[] };
      integrity: { digest: string };
    };
    record.metrics.limitations.push(value);
    record.integrity.digest = heldChecker.computedDigest(record);
    return heldChecker.checkEvaluation(record).map(finding => finding.id);
  };

  it.each(['한', '\u0301', '٥', '‿', '𐐀'])(
    'documents the held-checker compatibility gap for Unicode suffix %s',
    character => {
      const value = `term_${'a'.repeat(12)}-${character}`;
      expect(policy.classify(value).classification).toBe('connected_vocabulary');
      expect(heldFindingIds(value)).toContain('runtime_handle_value');
    },
  );

  it('preserves agreement that terminal opaque handles remain prohibited', () => {
    const value = `term_${'a'.repeat(12)}-`;
    expect(policy.classify(value).classification).toBe('opaque_runtime_handle');
    expect(heldFindingIds(value)).toContain('runtime_handle_value');
  });
});
