import { describe, expect, it } from 'vitest';

import {
  BoundedLocalLocatorPolicy,
  ExplicitLocalAssignmentPolicy,
  type HardTailPunctuationPolicy,
  type IdentifierContinuationPolicy,
  LocatorDecision,
  ReferenceSpan,
  ReferenceSpanScanner,
  UnicodeHardTailPunctuationPolicy,
  UnicodeIdentifierContinuationPolicy,
} from './local-locator-policy.js';

const prohibitedSnapshot = {
  classification: 'prohibited_local_locator',
  prohibited: true,
  policyRevision: 'bounded-local-locator/v2',
} as const;

const safeSnapshot = {
  classification: 'safe_non_local_reference',
  prohibited: false,
  policyRevision: 'bounded-local-locator/v2',
} as const;

const unicode17MarkDeltaRanges = [
  [0x1acf, 0x1add],
  [0x1ae0, 0x1aeb],
  [0x10efa, 0x10efb],
  [0x11b60, 0x11b67],
  [0x1e6e3, 0x1e6e3],
  [0x1e6e6, 0x1e6e6],
  [0x1e6ee, 0x1e6ef],
  [0x1e6f5, 0x1e6f5],
] as const;

describe('ReferenceSpanScanner', () => {
  it('retains typed URI, query, and pattern spans instead of masking their contents', () => {
    const value =
      'next=file:/docs/start https://example.com/docs query:next=/docs/start regex: /https?:\\/\\/[a-z/]+/i';
    const projection = new ReferenceSpanScanner().scan(value);

    expect(projection.fileParameters).toHaveLength(1);
    expect(projection.uris).toHaveLength(1);
    expect(projection.queries).toHaveLength(1);
    expect(projection.patterns).toHaveLength(1);
    expect(projection.uris[0]?.kind).toBe('uri');
    expect(projection.queries[0]?.kind).toBe('query');
    expect(projection.patterns[0]?.kind).toBe('pattern');
    expect(projection.fileParameters[0]?.kind).toBe('file_parameter');
    expect(Object.isFrozen(projection)).toBe(true);
    expect(Object.isFrozen(projection.uris)).toBe(true);
    expect(Object.isFrozen(projection.uris[0])).toBe(true);
  });

  it('rejects invalid span construction and exposes immutable range behavior', () => {
    expect(() => new ReferenceSpan(3, 3, 'uri')).toThrow(/positive, ordered/u);
    const span = new ReferenceSpan(2, 5, 'query');
    expect(span.contains(2)).toBe(true);
    expect(span.contains(5)).toBe(false);
    expect(span.overlaps(4, 7)).toBe(true);
    expect(span.overlaps(5, 7)).toBe(false);
    expect(span.containsRange(2, 5)).toBe(true);
    expect(span.containsRange(4, 6)).toBe(false);
    expect(span.containsRange(4, 4)).toBe(false);
  });
});

describe('BoundedLocalLocatorPolicy', () => {
  const policy = new BoundedLocalLocatorPolicy();

  it.each([
    '/Users/example/private',
    '/arbitrary-root/private',
    '/任意/秘密',
    String.raw`C:\Users\example\private`,
    String.raw`\\host\share\private`,
    'file:/arbitrary-root/private',
    'path=/arbitrary-root/private',
    'path:/任意/秘密',
    'source:/arbitrary-root/private',
    'source:file:/arbitrary-root/private',
    'source:C:/private/item',
    String.raw`source:\\host\share\private`,
    'https://example.com/docs)/使用者/秘密',
    'https://example.com/docs)/arbitrary-root/private',
    'profile://example.com/docs。/임의/비공개',
    'https://example.com/docs,file:/arbitrary-root/private',
    String.raw`https://example.com/docs,C:\arbitrary-root\private`,
    String.raw`https://example.com/docs,\arbitrary-root\private`,
    String.raw`https://example.com/docs,\\server\share\private`,
    'query:next=/docs/start）/arbitrary-root/private',
    'query:next=/docs/start?local=/Users/example/private',
    'https://host/docs?source=/Users/example/private',
    'profile://host/docs?path:/任意/秘密',
    'query:next=/docs?cwd:/Users/example/private',
  ])('prohibits the bounded actual or composed local locator %s', value => {
    expect(policy.classify(value).snapshot()).toEqual(prohibitedSnapshot);
  });

  it('retains Unicode 17 punctuation-delimited local tails on the Unicode 16 baseline', () => {
    const boundary = '\u{10ed0}';
    const wrappers = [
      'https://host/docs?next=file:/docs/start',
      'profile://host/docs?next=file:/docs/start',
    ];
    const locators = [
      '/arbitrary-root/private',
      '/任意/秘密',
      'C:/arbitrary-root/private',
      String.raw`C:\arbitrary-root\private`,
      String.raw`\arbitrary-root\private`,
      '//server/share/private',
    ];

    let checked = 0;
    for (const wrapper of wrappers) {
      for (const locator of locators) {
        expect(policy.classify(`${wrapper}${boundary}${locator}`).prohibited).toBe(true);
        checked += 1;
      }
    }
    expect(checked).toBe(12);
  });

  it('uses an immutable Unicode hard-tail punctuation policy', () => {
    const punctuationPolicy = new UnicodeHardTailPunctuationPolicy();
    expect(punctuationPolicy.contains('\u{10ed0}')).toBe(true);
    expect(punctuationPolicy.contains('‿')).toBe(false);
    expect(punctuationPolicy.contains('/')).toBe(false);
    expect(Object.isFrozen(punctuationPolicy)).toBe(true);
  });

  it('delegates composed URI tails to the injected hard-tail punctuation owner', () => {
    const calls: string[] = [];
    const punctuationPolicy: HardTailPunctuationPolicy = {
      contains(character) {
        calls.push(character);
        return character === '^';
      },
    };
    const locatorPolicy = new BoundedLocalLocatorPolicy(
      undefined,
      undefined,
      undefined,
      punctuationPolicy,
    );

    expect(
      locatorPolicy.classify('https://host/docs?next=file:/docs/start^/arbitrary-root/private')
        .prohibited,
    ).toBe(true);
    expect(calls).toContain('^');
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
    'next=file:/docs/start',
    'NEXT = file:/docs/start',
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
  ])('keeps the declared URI, pattern, ratio, or repository reference %s compatible', value => {
    expect(policy.classify(value).snapshot()).toEqual(safeSnapshot);
  });

  it('distinguishes all balanced and unmatched delimiter directions', () => {
    const delimiterPairs = [
      ['(', ')'],
      ['[', ']'],
      ['{', '}'],
      ['<', '>'],
      ['（', '）'],
      ['［', '］'],
      ['｛', '｝'],
      ['【', '】'],
      ['〔', '〕'],
      ['〈', '〉'],
      ['《', '》'],
      ['「', '」'],
      ['『', '』'],
    ] as const;

    for (const [opening, closing] of delimiterPairs) {
      expect(
        policy.classify(`https://example.com/docs${opening}/arbitrary/root`).prohibited,
        `unmatched opening ${opening}`,
      ).toBe(true);
      expect(
        policy.classify(`https://example.com/docs${closing}/arbitrary/root`).prohibited,
        `unmatched closing ${closing}`,
      ).toBe(true);
      expect(
        policy.classify(
          `https://example.com/docs${opening}/repository/relative${closing}/reference`,
        ).prohibited,
        `balanced pair ${opening}${closing}`,
      ).toBe(false);
    }
  });

  it('rejects every explicit local-assignment key and supported locator form in spans', () => {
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
      'uri',
      'source',
    ];
    const locators = [
      '/arbitrary-root/private',
      '/任意/秘密',
      'file:/arbitrary-root/private',
      'C:/arbitrary-root/private',
      String.raw`C:\arbitrary-root\private`,
      String.raw`\arbitrary-root\private`,
      String.raw`\\server\share\private`,
    ];
    for (const key of keys) {
      for (const locator of locators) {
        for (const separator of ['=', ':']) {
          for (const value of [
            `https://example.com/docs?${key}${separator}${locator}`,
            `https://example.com/docs/${key}${separator}${locator}`,
            `https://example.com/docs。${key}${separator}${locator}`,
            `query:next=/docs/start?${key}${separator}${locator}`,
          ]) {
            expect(policy.classify(value).prohibited, value).toBe(true);
          }
        }
      }
    }
  });

  it('keeps a non-local parameter whose value begins with file:/ compatible', () => {
    for (const value of [
      'next=file:/docs/start',
      'NEXT = file:/docs/start',
      'https://example.com/search?next=file:/docs/start',
    ]) {
      expect(policy.classify(value).snapshot(), value).toEqual(safeSnapshot);
    }
  });

  it('requires an exact local-assignment key boundary in every reference context', () => {
    const connectorPunctuation = ['_', '‿', '⁀', '⁔', '︳', '︴', '﹍', '﹎', '﹏', '＿'];
    const largerKeyPrefixes = [
      'profile_',
      'remote-',
      'my_',
      '경로_',
      'á_',
      'x1_',
      ...connectorPunctuation,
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
    for (const prefix of largerKeyPrefixes) {
      for (const key of keys) {
        for (const separator of ['=', ':']) {
          for (const value of [
            `https://example.com/docs?${prefix}${key}${separator}/repository/reference`,
            `profile://example/docs?${prefix}${key}${separator}/repository/reference`,
            `query:next=/docs?${prefix}${key}${separator}/repository/reference`,
          ]) {
            expect(policy.classify(value).snapshot(), value).toEqual(safeSnapshot);
          }
        }
      }
    }
  });

  it('keeps local tails after a safe file parameter visible to the composed policy', () => {
    for (const value of [
      'next=file:/docs/start?path=/arbitrary-root/private',
      'next=file:/docs/start)/arbitrary-root/private',
      'next=file:/docs/start。/任意/秘密',
      'next=file:/docs/start:path:/arbitrary-root/private',
      'next=file:/docs/start:C:/private/item',
      'next=file:/docs/start:file:/arbitrary-root/private',
      String.raw`next=file:/docs/start:\\server\share\private`,
      'next=file:/docs/start%/arbitrary-root/private',
    ]) {
      expect(policy.classify(value).snapshot(), value).toEqual(prohibitedSnapshot);
    }
  });

  it('does not let the safe file parameter suppress 7,040 later assignments', () => {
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
    const locators = [
      '/arbitrary-root/private',
      '/任意/秘密',
      'file:/arbitrary-root/private',
      'C:/arbitrary-root/private',
      String.raw`C:\arbitrary-root\private`,
      String.raw`\arbitrary-root\private`,
      String.raw`\\server\share\private`,
      '//server/share/private',
    ];
    const boundaries = [':', '%', ',', ';', '|', ')', '）', '。', '?', '#'];
    let checked = 0;
    for (const key of keys) {
      for (const separator of ['=', ':']) {
        for (const locator of locators) {
          for (const boundary of boundaries) {
            const assignment = `${key}${separator}${locator}`;
            for (const value of [
              `next=file:/docs/start${boundary}${assignment}`,
              `https://host/docs?next=file:/docs/start${boundary}${assignment}`,
              `profile://host/docs?next=file:/docs/start${boundary}${assignment}`,
              `query:next=/docs?next=file:/docs/start${boundary}${assignment}`,
            ]) {
              expect(policy.classify(value).snapshot(), value).toEqual(prohibitedSnapshot);
              checked += 1;
            }
          }
        }
      }
    }
    expect(checked).toBe(7_040);
  });

  it('does not let an enclosing reference span suppress 96 later local tails', () => {
    const prefixes = [
      'next=file:/docs/start',
      'https://host/docs?next=file:/docs/start',
      'profile://host/docs?next=file:/docs/start',
      'query:next=/docs?next=file:/docs/start',
    ];
    const boundaries = [':', '%', '。'];
    const locators = [
      '/arbitrary-root/private',
      '/任意/秘密',
      'file:/arbitrary-root/private',
      'C:/arbitrary-root/private',
      String.raw`C:\arbitrary-root\private`,
      String.raw`\arbitrary-root\private`,
      String.raw`\\server\share\private`,
      '//server/share/private',
    ];
    let checked = 0;
    for (const prefix of prefixes) {
      for (const boundary of boundaries) {
        for (const locator of locators) {
          const value = `${prefix}${boundary}${locator}`;
          expect(policy.classify(value).snapshot(), value).toEqual(prohibitedSnapshot);
          checked += 1;
        }
      }
    }
    expect(checked).toBe(96);
  });

  it('keeps every selected identifier continuation before a repository-relative slash', () => {
    const continuations = ['_', '‿', '⁀', '⁔', '︳', '︴', '﹍', '﹎', '﹏', '＿', '\u0301', '𐐀'];
    let checked = 0;
    for (const continuation of continuations) {
      for (const value of [
        `segment${continuation}/repository/reference`,
        `ref:segment${continuation}/repository/reference`,
      ]) {
        expect(policy.classify(value).snapshot(), value).toEqual(safeSnapshot);
        checked += 1;
      }
    }
    expect(checked).toBe(24);
  });

  it('exhaustively keeps marks, connector punctuation, and an astral sample before slash', () => {
    const continuations = new Set<string>();
    const astralLetters: string[] = [];
    for (let codePoint = 0; codePoint <= 0x10ffff; codePoint += 1) {
      if (codePoint >= 0xd800 && codePoint <= 0xdfff) continue;
      const character = String.fromCodePoint(codePoint);
      if (/[\p{M}\p{Pc}]/u.test(character)) continuations.add(character);
      if (codePoint > 0xffff && /\p{L}/u.test(character) && astralLetters.length < 62) {
        astralLetters.push(character);
      }
    }
    for (const [start, end] of unicode17MarkDeltaRanges) {
      for (let codePoint = start; codePoint <= end; codePoint += 1) {
        continuations.add(String.fromCodePoint(codePoint));
      }
    }
    for (const character of astralLetters) continuations.add(character);

    let checked = 0;
    for (const continuation of continuations) {
      for (const value of [
        `segment${continuation}/repository/reference`,
        `ref:segment${continuation}/repository/reference`,
        `label=segment${continuation}/repository/reference`,
      ]) {
        expect(policy.classify(value).snapshot(), value).toEqual(safeSnapshot);
        checked += 1;
      }
    }
    expect(checked).toBe(continuations.size * 3);
    expect(checked).toBe(7_845);
  });

  it('returns immutable decisions and rejects contradictory construction', () => {
    const decision = policy.classify('docs/reference/example.md');
    expect(Object.isFrozen(decision)).toBe(true);
    expect(Object.isFrozen(decision.snapshot())).toBe(true);
    expect(() => new LocatorDecision('safe_non_local_reference', true)).toThrow(
      /classification invariant/u,
    );
  });
});

describe('UnicodeIdentifierContinuationPolicy', () => {
  it('is the injected boundary owner for span, assignment, direct, and composed scans', () => {
    class ObservedIdentifierPolicy implements IdentifierContinuationPolicy {
      readonly delegate = new UnicodeIdentifierContinuationPolicy();
      containsCalls = 0;
      boundaryCalls = 0;

      contains(character: string): boolean {
        this.containsCalls += 1;
        return this.delegate.contains(character);
      }

      hasBoundaryBefore(value: string, index: number): boolean {
        this.boundaryCalls += 1;
        return this.delegate.hasBoundaryBefore(value, index);
      }
    }

    const identifierPolicy = new ObservedIdentifierPolicy();
    const locatorPolicy = new BoundedLocalLocatorPolicy(identifierPolicy);

    expect(locatorPolicy.classify('path=/arbitrary-root/private').prohibited).toBe(true);
    expect(locatorPolicy.classify('file:/arbitrary-root/private').prohibited).toBe(true);
    expect(locatorPolicy.classify('https://host/docs。/任意/秘密').prohibited).toBe(true);
    expect(identifierPolicy.boundaryCalls).toBeGreaterThan(0);
    expect(identifierPolicy.containsCalls).toBeGreaterThan(0);

    identifierPolicy.containsCalls = 0;
    identifierPolicy.boundaryCalls = 0;
    expect(locatorPolicy.classify('profile‿/repository/reference').prohibited).toBe(false);
    expect(identifierPolicy.containsCalls).toBeGreaterThan(0);
  });
});

describe('ExplicitLocalAssignmentPolicy', () => {
  it('owns assignment grammar independently from URI and query span classification', () => {
    const policy = new ExplicitLocalAssignmentPolicy();
    expect(policy.contains('source:/任意/秘密', [])).toBe(true);
    expect(policy.contains('path=C:/private/item', [])).toBe(true);
    const fileParameterSpans = new ReferenceSpanScanner().scan('next=file:/docs/start');
    expect(policy.contains('next=file:/docs/start', fileParameterSpans.fileParameters)).toBe(false);
    expect(policy.contains('https://host?profile_file=/repository/reference', [])).toBe(false);
    expect(policy.contains('profile://host?remote-file:/repository/reference', [])).toBe(false);
    expect(policy.contains('query:next=/docs?my_path=/repository/reference', [])).toBe(false);
  });
});
