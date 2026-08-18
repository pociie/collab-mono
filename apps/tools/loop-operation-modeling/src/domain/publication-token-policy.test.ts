import { describe, expect, it } from 'vitest';

import {
  ComposedRuntimeTokenPolicy,
  RuntimeTokenDecision,
  UnicodeConnectionProfile,
  type RuntimeTokenClassification,
} from './publication-token-policy.js';
import {
  UnicodePunctuationProfile,
  unicode17IdentifierContinuationDeltaRanges,
  unicode17PunctuationDeltaRanges,
} from './unicode-connection-profile.js';

class RuntimeTokenScenarioBuilder {
  #prefix = 'term';
  #core = 'a'.repeat(12);
  #suffix = '';

  withPrefix(prefix: string): RuntimeTokenScenarioBuilder {
    const next = new RuntimeTokenScenarioBuilder();
    next.#prefix = prefix;
    next.#core = this.#core;
    next.#suffix = this.#suffix;
    return next;
  }

  withSuffix(suffix: string): RuntimeTokenScenarioBuilder {
    const next = new RuntimeTokenScenarioBuilder();
    next.#prefix = this.#prefix;
    next.#core = this.#core;
    next.#suffix = suffix;
    return next;
  }

  withCore(core: string): RuntimeTokenScenarioBuilder {
    const next = new RuntimeTokenScenarioBuilder();
    next.#prefix = this.#prefix;
    next.#core = core;
    next.#suffix = this.#suffix;
    return next;
  }

  build(): string {
    return `${this.#prefix}_${this.#core}${this.#suffix}`;
  }
}

describe('UnicodeConnectionProfile', () => {
  it.each([
    ['ASCII letter', 'm'],
    ['non-ASCII letter', '한'],
    ['combining mark', '\u0301'],
    ['non-ASCII decimal digit', '٥'],
    ['letter number', 'Ⅷ'],
    ['connector punctuation', '‿'],
    ['astral letter', '𐐀'],
  ])('connects the selected %s category without normalization', (_name, character) => {
    expect(new UnicodeConnectionProfile().isConnected(character)).toBe(true);
  });

  it.each(['-', '.', ',', '，', '/', ' ', '🙂'])(
    'does not promote hard-tail or unrelated %s punctuation',
    character => {
      expect(new UnicodeConnectionProfile().isConnected(character)).toBe(false);
    },
  );

  it('publishes an immutable, normalization-free profile snapshot', () => {
    const profile = new UnicodeConnectionProfile();
    const snapshot = profile.snapshot();
    expect(snapshot).toEqual({
      revision: 'unicode-connection/v1',
      unicodeVersion: '17.0.0',
      supportedRuntimeBaseline: '16.0.0',
      deltaCodePointCount: 4699,
      deltaRangeCount: 27,
      categories: ['letter', 'mark', 'number', 'connector_punctuation'],
      normalization: 'none',
    });
    expect(Object.isFrozen(snapshot)).toBe(true);
    expect(Object.isFrozen(snapshot.categories)).toBe(true);
    expect(Object.isFrozen(profile)).toBe(true);
    expect(Object.isFrozen(unicode17IdentifierContinuationDeltaRanges)).toBe(true);
    expect(unicode17IdentifierContinuationDeltaRanges.every(Object.isFrozen)).toBe(true);
  });

  it('pins every Unicode 17 identifier-continuation delta on the Unicode 16 baseline', () => {
    const profile = new UnicodeConnectionProfile();
    let previousEnd = -1;
    let checked = 0;
    for (const [start, end] of unicode17IdentifierContinuationDeltaRanges) {
      expect(start).toBeGreaterThan(previousEnd);
      for (let codePoint = start; codePoint <= end; codePoint += 1) {
        expect(
          profile.isConnected(String.fromCodePoint(codePoint)),
          `U+${codePoint.toString(16)}`,
        ).toBe(true);
        checked += 1;
      }
      previousEnd = end;
    }
    expect(checked).toBe(4_699);
  });
});

describe('UnicodePunctuationProfile', () => {
  it('pins the Unicode 17 punctuation delta over the supported Unicode 16 baseline', () => {
    const profile = new UnicodePunctuationProfile();
    const snapshot = profile.snapshot();

    expect(profile.isPunctuation('\u{10ed0}')).toBe(true);
    expect(profile.isPunctuation('A')).toBe(false);
    expect(snapshot).toEqual({
      revision: 'unicode-punctuation/v1',
      unicodeVersion: '17.0.0',
      supportedRuntimeBaseline: '16.0.0',
      deltaCodePointCount: 1,
      deltaRangeCount: 1,
      category: 'punctuation',
    });
    expect(Object.isFrozen(profile)).toBe(true);
    expect(Object.isFrozen(snapshot)).toBe(true);
    expect(Object.isFrozen(unicode17PunctuationDeltaRanges)).toBe(true);
    expect(unicode17PunctuationDeltaRanges.every(Object.isFrozen)).toBe(true);
  });

  it('keeps the complete Unicode 17 punctuation count stable across supported runtimes', () => {
    const profile = new UnicodePunctuationProfile();
    let checked = 0;
    for (let codePoint = 0; codePoint <= 0x10ffff; codePoint += 1) {
      if (codePoint >= 0xd800 && codePoint <= 0xdfff) {
        codePoint = 0xdfff;
        continue;
      }
      if (profile.isPunctuation(String.fromCodePoint(codePoint))) checked += 1;
    }
    expect(checked).toBe(856);
  });
});

describe('ComposedRuntimeTokenPolicy', () => {
  const policy = new ComposedRuntimeTokenPolicy();
  const token = new RuntimeTokenScenarioBuilder();

  it.each([
    ['ASCII suffix', '-more'],
    ['Unicode letter suffix', '-한글'],
    ['combining-mark suffix', '-\u0301'],
    ['Unicode number suffix', '-٥'],
    ['connector-punctuation suffix', '-‿'],
    ['astral-letter suffix', '-𐐀'],
    ['direct Unicode suffix', '한'],
  ])('keeps %s connected vocabulary distinct from an opaque handle', (_name, suffix) => {
    expect(policy.classify(token.withSuffix(suffix).build()).snapshot()).toMatchObject({
      classification: 'connected_vocabulary',
      boundary: 'connected_suffix',
      prohibited: false,
    });
  });

  it.each(['', '-', '- ', '-.', '-，', '-/'])(
    'keeps terminal or hard-tail %s opaque and prohibited',
    suffix => {
      expect(policy.classify(token.withSuffix(suffix).build()).snapshot()).toMatchObject({
        classification: 'opaque_runtime_handle',
        prohibited: true,
      });
    },
  );

  it('applies the same privacy boundary to UUID-shaped cores', () => {
    const uuid = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
    expect(policy.classify(token.withCore(uuid).build()).classification).toBe(
      'opaque_runtime_handle',
    );
    expect(policy.classify(token.withCore(uuid).withSuffix('-한').build()).classification).toBe(
      'connected_vocabulary',
    );
  });

  it.each(['session_control', 'ctx_value', 'term_sheet'])(
    'does not classify ordinary vocabulary %s as a runtime handle',
    value => {
      expect(policy.classify(value).snapshot()).toMatchObject({
        classification: 'ordinary_vocabulary',
        boundary: 'not_runtime_handle',
        prohibited: false,
      });
    },
  );

  it('returns immutable decisions and fresh snapshots', () => {
    const decision = policy.classify(token.withSuffix('-한').build());
    const first = decision.snapshot();
    const second = decision.snapshot();
    expect(Object.isFrozen(decision)).toBe(true);
    expect(Object.isFrozen(first)).toBe(true);
    expect(first).not.toBe(second);
  });

  it('rejects construction that contradicts classification privacy or boundary semantics', () => {
    expect(
      () => new RuntimeTokenDecision('connected_vocabulary', 'connected_suffix', true),
    ).toThrow(/classification invariant/u);
    expect(() => new RuntimeTokenDecision('ordinary_vocabulary', 'terminal', false)).toThrow(
      /classification invariant/u,
    );
  });

  it.each([
    ['opaque_runtime_handle', '', true],
    ['connected_vocabulary', '-한', false],
    ['ordinary_vocabulary', 'ordinary', false],
  ] as const)(
    'keeps classification %s aligned with its privacy outcome',
    (classification: RuntimeTokenClassification, suffix, prohibited) => {
      const candidate =
        classification === 'ordinary_vocabulary' ? suffix : token.withSuffix(suffix).build();
      expect(policy.classify(candidate).snapshot()).toMatchObject({ classification, prohibited });
    },
  );
});
