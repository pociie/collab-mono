import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import path from 'node:path';

import fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import { BoundedLocalLocatorPolicy } from '../../../domain/local-locator-policy.js';
import {
  ComposedRuntimeTokenPolicy,
  runtimeHandlePrefixes,
  type RuntimeTokenClassification,
} from '../../../domain/publication-token-policy.js';

const propertyRuns = 240;
const connectedSuffixSeed = 40001;
const opaqueTailSeed = 40002;
const locatorTailSeed = 40003;
const connectedSuffixPath = process.env.FAST_CHECK_CONNECTED_SUFFIX_PATH;
const opaqueTailPath = process.env.FAST_CHECK_OPAQUE_TAIL_PATH;
const locatorTailPath = process.env.FAST_CHECK_LOCATOR_TAIL_PATH;
const fixturePath = path.resolve(
  import.meta.dirname,
  '../../../../test-fixtures/unicode-composed-token-regressions.json',
);
const locatorFixturePath = path.resolve(
  import.meta.dirname,
  '../../../../test-fixtures/local-locator-regressions.json',
);
const repositoryRoot = path.resolve(import.meta.dirname, '../../../../../../../');
const heldCheckerPath = path.join(
  repositoryRoot,
  'artifacts/agent-loop/assessment/engineering-evaluation/six-mode-offline-evaluation/scripts/check_six_mode_offline_evaluation.cjs',
);
const heldExamplePath = path.join(
  repositoryRoot,
  'artifacts/agent-loop/assessment/engineering-evaluation/six-mode-offline-evaluation/examples/six-mode-offline-evaluation.example.json',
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

interface LocatorRegressionFixture {
  readonly schemaVersion: 'local-locator-regressions/v2';
  readonly policyRevision: 'bounded-local-locator/v2';
  readonly sanitizedOnly: true;
  readonly examples: readonly {
    readonly id: string;
    readonly value: string;
    readonly expectedProhibited: boolean;
    readonly expectedHeldProhibited: boolean;
    readonly expectedHeldProhibitedByUnicodeVersion?: Readonly<Record<string, boolean>>;
  }[];
}

interface HeldChecker {
  checkEvaluation(record: unknown): HeldFinding[];
  computedDigest(record: unknown): string;
  containsAbsoluteLocalLocator(value: string): boolean;
}

const loadRegressionFixture = (): RegressionFixture =>
  structuredClone(JSON.parse(readFileSync(fixturePath, 'utf8')) as RegressionFixture);
const loadLocatorRegressionFixture = (): LocatorRegressionFixture =>
  structuredClone(JSON.parse(readFileSync(locatorFixturePath, 'utf8')) as LocatorRegressionFixture);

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
const unicodeConnectorPunctuation = Object.freeze([
  '_',
  '‿',
  '⁀',
  '⁔',
  '︳',
  '︴',
  '﹍',
  '﹎',
  '﹏',
  '＿',
]);
const unicodeHardTailPunctuation = (() => {
  const punctuation = new Set<string>();
  for (let codePoint = 0; codePoint <= 0x10ffff; codePoint += 1) {
    if (codePoint >= 0xd800 && codePoint <= 0xdfff) {
      codePoint = 0xdfff;
      continue;
    }
    const character = String.fromCodePoint(codePoint);
    if (
      /\p{P}/u.test(character) &&
      !/\p{Pc}/u.test(character) &&
      !/[?&#=.:/!$'()*+@_~\\-]/u.test(character)
    ) {
      punctuation.add(character);
    }
  }
  punctuation.add('\u{10ed0}');
  return Object.freeze([...punctuation]);
})();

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
  const locatorPolicy = new BoundedLocalLocatorPolicy();

  const assertComposedLocalTailProperty = (replayPath?: string): void => {
    fc.assert(
      fc.property(
        fc.constantFrom('https://example.com/docs', 'profile://example/docs', 'query:next=/docs'),
        fc.constantFrom(...unicodeHardTailPunctuation),
        fc.constantFrom(
          '/arbitrary/root',
          '/任意/秘密',
          'file:/arbitrary/root',
          'C:/arbitrary/root',
          String.raw`C:\arbitrary\root`,
          String.raw`\arbitrary\root`,
          String.raw`\\server\share\root`,
          '//server/share/root',
        ),
        (referencePrefix, punctuation, localTail) => {
          const value = `${referencePrefix}${punctuation}${localTail}`;
          expect(locatorPolicy.classify(value).prohibited).toBe(true);
        },
      ),
      {
        seed: locatorTailSeed,
        numRuns: propertyRuns,
        verbose: true,
        ...(replayPath ? { path: replayPath } : {}),
      },
    );
  };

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

  it('replays immutable sanitized locator regressions before generated expansion', () => {
    const first = loadLocatorRegressionFixture();
    const second = loadLocatorRegressionFixture();
    expect(first).not.toBe(second);
    expect(first.schemaVersion).toBe('local-locator-regressions/v2');
    expect(first.policyRevision).toBe('bounded-local-locator/v2');
    expect(first.sanitizedOnly).toBe(true);
    for (const example of first.examples) {
      expect(locatorPolicy.classify(example.value).prohibited, example.id).toBe(
        example.expectedProhibited,
      );
      const runtimeUnicodeVersion = process.versions.unicode;
      const expectedHeldProhibited =
        (runtimeUnicodeVersion === undefined
          ? undefined
          : example.expectedHeldProhibitedByUnicodeVersion?.[runtimeUnicodeVersion]) ??
        example.expectedHeldProhibited;
      expect(heldChecker.containsAbsoluteLocalLocator(example.value), example.id).toBe(
        expectedHeldProhibited,
      );
    }
    const mutableCopy = first as unknown as { examples: { id: string }[] };
    mutableCopy.examples[0].id = 'mutated-copy';
    expect(second.examples[0]?.id).toBe('uri-unmatched-closing-unicode-root');
  });

  it('records the domain-owned assignment grammar where the held boundary is weaker', () => {
    const keys = [
      'cwd',
      'dir',
      'directory',
      'file',
      'filepath',
      'home',
      'local',
      'path',
      'root',
      'source',
      'uri',
    ];
    let checked = 0;
    let heldGapCount = 0;
    for (const key of keys) {
      for (const separator of ['=', ':']) {
        for (const value of [
          `https://host/docs?${key}${separator}/Users/example/private`,
          `profile://host/docs?${key}${separator}/任意/秘密`,
          `query:next=/docs?${key}${separator}C:/private/item`,
        ]) {
          expect(locatorPolicy.classify(value).prohibited, value).toBe(true);
          if (!heldChecker.containsAbsoluteLocalLocator(value)) heldGapCount += 1;
          checked += 1;
        }
      }
    }
    expect(checked).toBe(66);
    expect(heldGapCount).toBe(24);
  });

  it('exhaustively preserves Unicode punctuation-delimited local-tail privacy', () => {
    const prefixes = [
      'next=file:/docs/start',
      'https://host/docs?next=file:/docs/start',
      'profile://host/docs?next=file:/docs/start',
      'query:next=/docs?next=file:/docs/start',
    ];
    const tails = [
      '/arbitrary-root/private',
      '/任意/秘密',
      'file:/arbitrary-root/private',
      'C:/arbitrary-root/private',
      String.raw`C:\arbitrary-root\private`,
      String.raw`\arbitrary-root\private`,
      String.raw`\\server\share\private`,
      '//server/share/private',
    ];
    const boundaries = [...unicodeHardTailPunctuation, ':', '%'];
    let checked = 0;
    let heldGapCount = 0;
    for (const punctuation of boundaries) {
      for (const prefix of prefixes) {
        for (const tail of tails) {
          const value = `${prefix}${punctuation}${tail}`;
          expect(locatorPolicy.classify(value).prohibited, value).toBe(true);
          if (!heldChecker.containsAbsoluteLocalLocator(value)) heldGapCount += 1;
          checked += 1;
        }
      }
    }
    expect(unicodeHardTailPunctuation).toHaveLength(832);
    expect(checked).toBe(26_688);
    const baselineHeldGaps = 16;
    const unicode17DeltaHeldGaps = /\p{P}/u.test('\u{10ed0}') ? 0 : 16;
    expect(heldGapCount).toBe(baselineHeldGaps + unicode17DeltaHeldGaps);
  }, 20_000);

  it('shrinks and replays the composed local-tail boundary without owning its oracle', () => {
    assertComposedLocalTailProperty(locatorTailPath);
  });

  it('retains seed 40003 replay 2479:0 as domain evidence without held parity', () => {
    assertComposedLocalTailProperty('2479:0');
  });

  it.each([
    'url:https://example.com/reference/path',
    'url,http://example.com/reference/path',
    'ref:docs/reference/example.md',
    'package:artifacts/loop-architecture',
    'relative:./fixtures/example.json',
    'parent:../fixtures/example.json',
    'ratio:1/2',
    'https://[::1]/health',
    'https://example.com/search?next=/docs/start',
    'https://example.com/#/docs/start',
    'https://example.com/reference/C:/docs/start',
    'https://example.com/search?next=file:/docs/start',
    'https://example.com/reference/a(b)/c',
    "https://example.com/author's/reference",
    "profile://example/team's/reference",
    'package(name)/subpath',
    '(draft)/example.md',
    'package[name]/subpath',
    'package{name}/subpath',
    'docs/(draft)/example.md',
    'docs/（draft）/example.md',
    'docs/［draft］/example.md',
    'docs/【draft】/example.md',
    'docs/《draft》/example.md',
    'docs/「draft」/example.md',
    'docs/『draft』/example.md',
    '50%/50%',
    '(1)/2',
    'pattern:/example/',
    'ratio:1 / 2',
    'ratio:(1) / (2)',
    'pattern: /example/',
    'query:next=/docs/start',
    'label_https://example.com/search?next=/Users/example/private',
    'profile://not-a-file-url',
    'pattern:/[/]/',
    'regex: /[a/b]+/giu',
    String.raw`pattern:/[\\/]/`,
    String.raw`regex: /https?:\/\/[a-z/]+/i`,
  ])('preserves the held compatibility result for safe reference %s', value => {
    expect(locatorPolicy.classify(value).prohibited).toBe(false);
    expect(heldChecker.containsAbsoluteLocalLocator(value)).toBe(false);
  });

  it('preserves exact-key and bare safe-file-parameter compatibility beyond held parity', () => {
    expect(locatorPolicy.classify('next=file:/docs/start').prohibited).toBe(false);

    const largerKeyPrefixes = [
      'profile_',
      'remote-',
      'my_',
      '경로_',
      'á_',
      'x1_',
      ...unicodeConnectorPunctuation,
    ];
    const keys = [
      'cwd',
      'dir',
      'directory',
      'file',
      'filepath',
      'home',
      'local',
      'path',
      'root',
      'source',
      'uri',
    ];
    let checked = 1;
    for (const prefix of largerKeyPrefixes) {
      for (const key of keys) {
        for (const separator of ['=', ':']) {
          for (const value of [
            `https://example.com/docs?${prefix}${key}${separator}/repository/reference`,
            `profile://example/docs?${prefix}${key}${separator}/repository/reference`,
            `query:next=/docs?${prefix}${key}${separator}/repository/reference`,
          ]) {
            expect(locatorPolicy.classify(value).prohibited, value).toBe(false);
            checked += 1;
          }
        }
      }
    }
    expect(checked).toBe(1 + largerKeyPrefixes.length * keys.length * 2 * 3);
  });

  it('keeps every Unicode connector punctuation as an identifier continuation', () => {
    let checked = 0;
    for (const connector of unicodeConnectorPunctuation) {
      for (const key of ['profile', 'remote', 'my']) {
        for (const value of [
          `https://example.com/docs?${key}${connector}file:/repository/reference`,
          `profile://example/docs?${key}${connector}file:/repository/reference`,
          `query:next=/docs?${key}${connector}file:/repository/reference`,
        ]) {
          expect(locatorPolicy.classify(value).prohibited, value).toBe(false);
          checked += 1;
        }
      }
    }
    expect(checked).toBe(90);
  });
});
