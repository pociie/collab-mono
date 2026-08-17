import { describe, expect, it } from 'vitest';

import {
  BoundedLocalLocatorPolicy,
  ComposedRuntimeTokenPolicy,
  LocatorDecision,
  RuntimeTokenDecision,
  UnicodeConnectionProfile,
  type RuntimeTokenClassification,
} from './publication-token-policy.js';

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
    const snapshot = new UnicodeConnectionProfile().snapshot();
    expect(snapshot).toEqual({
      revision: 'unicode-connection/v1',
      categories: ['letter', 'mark', 'number', 'connector_punctuation'],
      normalization: 'none',
    });
    expect(Object.isFrozen(snapshot)).toBe(true);
    expect(Object.isFrozen(snapshot.categories)).toBe(true);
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

describe('BoundedLocalLocatorPolicy', () => {
  const policy = new BoundedLocalLocatorPolicy();

  it.each([
    '/Users/example/private',
    '/etc/example',
    '/arbitrary-root/private',
    '/사용자/비공개',
    '/使用者/秘密',
    '/任意/秘密',
    String.raw`C:\Users\example\private`,
    String.raw`\\host\share\private`,
    'file:/Users/example/private',
    'file://Users/example/private',
    'file:///Users/example/private',
    'file:/arbitrary-root/private',
    'query:path=/사용자/비공개',
    'query:path=/tmp/example',
    'path=/arbitrary-root/private',
    'path:/任意/秘密',
    'source:/arbitrary-root/private',
    'source:file:/arbitrary-root/private',
    'source:C:/private/item',
    String.raw`source:\\host\share\private`,
    'https://example.com/docs，/Users/example/private',
    'https://example.com/docs，/arbitrary-root/private',
    'https://example.com/docs。C:/private/item',
    String.raw`https://example.com/docs。\\host\share\private`,
    'https://example.com/docs。file:/arbitrary-root/private',
    'query:next=/safe，/arbitrary-root/private',
    String.raw`query:next=/safe。C:\private\item`,
  ])('prohibits the bounded actual local-locator case %s', value => {
    expect(policy.classify(value).snapshot()).toEqual({
      classification: 'prohibited_local_locator',
      prohibited: true,
      policyRevision: 'bounded-local-locator/v1',
    });
  });

  it.each([
    'docs/reference/example.md',
    'package(name)/subpath',
    'package［name］/subpath',
    'https://example.com/reference/path',
    'https://example.com/docs:topic?next=section',
    'profile://team/reference',
    'query:next=/safe/reference',
    './relative/reference',
    '../relative/reference',
    'coverage 7/9',
  ])('keeps balanced and URI-safe non-local reference %s compatible', value => {
    expect(policy.classify(value).snapshot()).toEqual({
      classification: 'safe_non_local_reference',
      prohibited: false,
      policyRevision: 'bounded-local-locator/v1',
    });
  });

  it('rejects a locator decision with contradictory privacy semantics', () => {
    expect(() => new LocatorDecision('safe_non_local_reference', true)).toThrow(
      /classification invariant/u,
    );
  });
});
