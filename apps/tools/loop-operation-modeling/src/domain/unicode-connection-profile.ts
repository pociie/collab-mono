export type UnicodeConnectionCategory = 'letter' | 'mark' | 'number' | 'connector_punctuation';

export interface UnicodeConnectionProfileSnapshot {
  readonly revision: 'unicode-connection/v1';
  readonly unicodeVersion: '17.0.0';
  readonly supportedRuntimeBaseline: '16.0.0';
  readonly deltaCodePointCount: 4699;
  readonly deltaRangeCount: 27;
  readonly categories: readonly UnicodeConnectionCategory[];
  readonly normalization: 'none';
}

export interface UnicodePunctuationProfileSnapshot {
  readonly revision: 'unicode-punctuation/v1';
  readonly unicodeVersion: '17.0.0';
  readonly supportedRuntimeBaseline: '16.0.0';
  readonly deltaCodePointCount: 1;
  readonly deltaRangeCount: 1;
  readonly category: 'punctuation';
}

export type UnicodeCodePointRange = readonly [start: number, end: number];

const unicodeRange = (start: number, end: number): UnicodeCodePointRange =>
  Object.freeze([start, end] as const);

const connectionCategories = Object.freeze([
  'letter',
  'mark',
  'number',
  'connector_punctuation',
] as const);

const unicodeConnectionPattern = /^[\p{L}\p{M}\p{N}\p{Pc}]$/u;
const unicodePunctuationPattern = /^\p{P}$/u;

// Unicode 17 L/M/N/Pc additions over the supported Node 22.22 Unicode 16
// baseline, compacted into contiguous union ranges from DerivedGeneralCategory.
export const unicode17IdentifierContinuationDeltaRanges: readonly UnicodeCodePointRange[] =
  Object.freeze([
    unicodeRange(0x088f, 0x088f),
    unicodeRange(0x0c5c, 0x0c5c),
    unicodeRange(0x0cdc, 0x0cdc),
    unicodeRange(0x1acf, 0x1add),
    unicodeRange(0x1ae0, 0x1aeb),
    unicodeRange(0xa7ce, 0xa7cf),
    unicodeRange(0xa7d2, 0xa7d2),
    unicodeRange(0xa7d4, 0xa7d4),
    unicodeRange(0xa7f1, 0xa7f1),
    unicodeRange(0x10940, 0x10959),
    unicodeRange(0x10ec5, 0x10ec7),
    unicodeRange(0x10efa, 0x10efb),
    unicodeRange(0x11b60, 0x11b67),
    unicodeRange(0x11db0, 0x11ddb),
    unicodeRange(0x11de0, 0x11de9),
    unicodeRange(0x16ea0, 0x16eb8),
    unicodeRange(0x16ebb, 0x16ed3),
    unicodeRange(0x16ff2, 0x16ff6),
    unicodeRange(0x187f8, 0x187ff),
    unicodeRange(0x18d09, 0x18d1e),
    unicodeRange(0x18d80, 0x18df2),
    unicodeRange(0x1e6c0, 0x1e6de),
    unicodeRange(0x1e6e0, 0x1e6f5),
    unicodeRange(0x1e6fe, 0x1e6ff),
    unicodeRange(0x2b73a, 0x2b73f),
    unicodeRange(0x2cea2, 0x2cead),
    unicodeRange(0x323b0, 0x33479),
  ]);

// Unicode 17 punctuation addition over the supported Node 22.22 Unicode 16
// baseline, derived from UnicodeData and DerivedGeneralCategory.
export const unicode17PunctuationDeltaRanges: readonly UnicodeCodePointRange[] = Object.freeze([
  unicodeRange(0x10ed0, 0x10ed0),
]);

const isUnicode17DeltaCodePoint = (codePoint: number): boolean =>
  unicode17IdentifierContinuationDeltaRanges.some(
    ([start, end]) => codePoint >= start && codePoint <= end,
  );

const isUnicode17PunctuationDeltaCodePoint = (codePoint: number): boolean =>
  unicode17PunctuationDeltaRanges.some(([start, end]) => codePoint >= start && codePoint <= end);

export class UnicodeConnectionProfile {
  constructor() {
    Object.freeze(this);
  }

  isConnected(character: string): boolean {
    if ([...character].length !== 1) return false;
    const codePoint = character.codePointAt(0);
    return (
      unicodeConnectionPattern.test(character) ||
      (codePoint !== undefined && isUnicode17DeltaCodePoint(codePoint))
    );
  }

  snapshot(): UnicodeConnectionProfileSnapshot {
    return Object.freeze({
      revision: 'unicode-connection/v1',
      unicodeVersion: '17.0.0',
      supportedRuntimeBaseline: '16.0.0',
      deltaCodePointCount: 4699,
      deltaRangeCount: 27,
      categories: Object.freeze([...connectionCategories]),
      normalization: 'none',
    });
  }
}

export class UnicodePunctuationProfile {
  constructor() {
    Object.freeze(this);
  }

  isPunctuation(character: string): boolean {
    if ([...character].length !== 1) return false;
    const codePoint = character.codePointAt(0);
    return (
      unicodePunctuationPattern.test(character) ||
      (codePoint !== undefined && isUnicode17PunctuationDeltaCodePoint(codePoint))
    );
  }

  snapshot(): UnicodePunctuationProfileSnapshot {
    return Object.freeze({
      revision: 'unicode-punctuation/v1',
      unicodeVersion: '17.0.0',
      supportedRuntimeBaseline: '16.0.0',
      deltaCodePointCount: 1,
      deltaRangeCount: 1,
      category: 'punctuation',
    });
  }
}
