import {
  UnicodeConnectionProfile,
  UnicodePunctuationProfile,
} from './unicode-connection-profile.js';

export type LocatorClassification = 'prohibited_local_locator' | 'safe_non_local_reference';

export interface LocatorDecisionSnapshot {
  readonly classification: LocatorClassification;
  readonly prohibited: boolean;
  readonly policyRevision: 'bounded-local-locator/v2';
}

export class LocatorDecision {
  constructor(
    readonly classification: LocatorClassification,
    readonly prohibited: boolean,
  ) {
    if (prohibited !== (classification === 'prohibited_local_locator')) {
      throw new Error('locator decision violates its classification invariant');
    }
    Object.freeze(this);
  }

  snapshot(): LocatorDecisionSnapshot {
    return Object.freeze({
      classification: this.classification,
      prohibited: this.prohibited,
      policyRevision: 'bounded-local-locator/v2',
    });
  }
}

export type ReferenceSpanKind = 'file_parameter' | 'pattern' | 'query' | 'uri';

export class ReferenceSpan {
  constructor(
    readonly start: number,
    readonly end: number,
    readonly kind: ReferenceSpanKind,
  ) {
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 0 || end <= start) {
      throw new Error('reference span must have a positive, ordered code-unit range');
    }
    Object.freeze(this);
  }

  contains(index: number): boolean {
    return index >= this.start && index < this.end;
  }

  containsRange(start: number, end: number): boolean {
    return end > start && start >= this.start && end <= this.end;
  }

  overlaps(start: number, end: number): boolean {
    return start < this.end && end > this.start;
  }
}

const uriReferencePattern = /(?:https?|profile):\/\/[^\s"`]+/giu;
const patternLiteralPrefixPattern = /(?:pattern|regex)\s*:\s*/giu;
const queryReferencePrefixPattern = /query\s*:\s*(?:next|redirect|return|route|target)\s*=\s*/giu;
const safeFileParameterPrefixPattern = /next\s*=\s*file:\//giu;
export interface IdentifierContinuationPolicy {
  contains(character: string): boolean;
  hasBoundaryBefore(value: string, index: number): boolean;
}

export interface HardTailPunctuationPolicy {
  contains(character: string): boolean;
}

export class UnicodeIdentifierContinuationPolicy implements IdentifierContinuationPolicy {
  constructor(private readonly connectionProfile = new UnicodeConnectionProfile()) {}

  contains(character: string): boolean {
    return character === '-' || this.connectionProfile.isConnected(character);
  }

  hasBoundaryBefore(value: string, index: number): boolean {
    return index === 0 || !this.contains(codePointAtOrBefore(value, index - 1).character);
  }
}

export class UnicodeHardTailPunctuationPolicy implements HardTailPunctuationPolicy {
  constructor(
    private readonly punctuationProfile = new UnicodePunctuationProfile(),
    private readonly connectionProfile = new UnicodeConnectionProfile(),
  ) {
    Object.freeze(this);
  }

  contains(character: string): boolean {
    return (
      this.punctuationProfile.isPunctuation(character) &&
      !this.connectionProfile.isConnected(character) &&
      !/[?&#=.:/!$'()*+@_~\\-]/u.test(character)
    );
  }
}

const defaultIdentifierContinuationPolicy = new UnicodeIdentifierContinuationPolicy();
const defaultHardTailPunctuationPolicy = new UnicodeHardTailPunctuationPolicy();

const collectSafeFileParameterSpans = (
  value: string,
  identifierPolicy: IdentifierContinuationPolicy,
): ReferenceSpan[] => {
  const spans: ReferenceSpan[] = [];
  safeFileParameterPrefixPattern.lastIndex = 0;
  for (
    let match = safeFileParameterPrefixPattern.exec(value);
    match;
    match = safeFileParameterPrefixPattern.exec(value)
  ) {
    if (!identifierPolicy.hasBoundaryBefore(value, match.index)) continue;
    const relativeStart = match[0].toLocaleLowerCase('en-US').lastIndexOf('file:/');
    const start = match.index + relativeStart;
    let end = safeFileParameterPrefixPattern.lastIndex;
    while (end < value.length) {
      const codePoint = value.codePointAt(end);
      if (codePoint === undefined) break;
      const character = String.fromCodePoint(codePoint);
      if (!identifierPolicy.contains(character) && !/[.~\/]/u.test(character)) break;
      end += character.length;
    }
    spans.push(new ReferenceSpan(start, end, 'file_parameter'));
  }
  return spans;
};

const collectPatternLiteralSpans = (
  value: string,
  identifierPolicy: IdentifierContinuationPolicy,
): ReferenceSpan[] => {
  const spans: ReferenceSpan[] = [];
  patternLiteralPrefixPattern.lastIndex = 0;
  for (
    let match = patternLiteralPrefixPattern.exec(value);
    match;
    match = patternLiteralPrefixPattern.exec(value)
  ) {
    if (!identifierPolicy.hasBoundaryBefore(value, match.index)) continue;
    const start = patternLiteralPrefixPattern.lastIndex;
    if (value[start] !== '/') continue;

    let escaped = false;
    let characterClass = false;
    for (let index = start + 1; index < value.length; index += 1) {
      const character = value[index];
      if (escaped) {
        escaped = false;
        continue;
      }
      if (character === '\\') {
        escaped = true;
        continue;
      }
      if (character === '[' && !characterClass) {
        characterClass = true;
        continue;
      }
      if (character === ']' && characterClass) {
        characterClass = false;
        continue;
      }
      if (character !== '/' || characterClass) continue;

      let end = index + 1;
      while (/[A-Za-z]/u.test(value[end] ?? '')) end += 1;
      spans.push(new ReferenceSpan(start, end, 'pattern'));
      patternLiteralPrefixPattern.lastIndex = end;
      break;
    }
  }
  return spans;
};

const collectQueryReferenceSpans = (
  value: string,
  identifierPolicy: IdentifierContinuationPolicy,
): ReferenceSpan[] => {
  const spans: ReferenceSpan[] = [];
  queryReferencePrefixPattern.lastIndex = 0;
  for (
    let match = queryReferencePrefixPattern.exec(value);
    match;
    match = queryReferencePrefixPattern.exec(value)
  ) {
    if (!identifierPolicy.hasBoundaryBefore(value, match.index)) continue;
    const start = queryReferencePrefixPattern.lastIndex;
    if (value[start] !== '/') continue;
    let end = start + 1;
    while (end < value.length && !/[\s"'`,;]/u.test(value[end] ?? '')) end += 1;
    spans.push(new ReferenceSpan(start, end, 'query'));
  }
  return spans;
};

export interface ReferenceSpanProjection {
  readonly fileParameters: readonly ReferenceSpan[];
  readonly patterns: readonly ReferenceSpan[];
  readonly queries: readonly ReferenceSpan[];
  readonly uris: readonly ReferenceSpan[];
}

export class ReferenceSpanScanner {
  constructor(
    private readonly identifierPolicy: IdentifierContinuationPolicy = defaultIdentifierContinuationPolicy,
  ) {}

  scan(value: string): ReferenceSpanProjection {
    uriReferencePattern.lastIndex = 0;
    const uris: ReferenceSpan[] = [];
    for (
      let match = uriReferencePattern.exec(value);
      match;
      match = uriReferencePattern.exec(value)
    ) {
      uris.push(new ReferenceSpan(match.index, match.index + match[0].length, 'uri'));
    }
    return Object.freeze({
      fileParameters: Object.freeze(collectSafeFileParameterSpans(value, this.identifierPolicy)),
      patterns: Object.freeze(collectPatternLiteralSpans(value, this.identifierPolicy)),
      queries: Object.freeze(collectQueryReferenceSpans(value, this.identifierPolicy)),
      uris: Object.freeze(uris),
    });
  }
}

const localAssignmentPrefixPattern =
  /(cwd|dir|directory|file|filepath|home|local|path|root|source|uri)\s*([:=])\s*/giu;
const repositoryPrefixBreakPattern = /[\s"'`,;:?&#=|]/u;
const knownLocalRoots = new Set([
  'etc',
  'home',
  'mnt',
  'opt',
  'private',
  'root',
  'tmp',
  'users',
  'var',
  'workspace',
  '사용자',
  '使用者',
]);
const closingDelimiterPairs = new Map<string, string>([
  [')', '('],
  [']', '['],
  ['}', '{'],
  ['>', '<'],
  ['）', '（'],
  ['］', '［'],
  ['｝', '｛'],
  ['】', '【'],
  ['〕', '〔'],
  ['〉', '〈'],
  ['》', '《'],
  ['」', '「'],
  ['』', '『'],
]);
const openingDelimiterPairs = new Map<string, string>(
  [...closingDelimiterPairs].map(([closing, opening]) => [opening, closing]),
);

const hasMatchOutsideSpans = (
  value: string,
  pattern: RegExp,
  spans: readonly ReferenceSpan[],
  identifierPolicy: IdentifierContinuationPolicy,
  hardTailPunctuationPolicy: HardTailPunctuationPolicy,
): boolean => {
  const flags = pattern.flags.includes('g') ? pattern.flags : `${pattern.flags}g`;
  const globalPattern = new RegExp(pattern.source, flags);
  for (let match = globalPattern.exec(value); match; match = globalPattern.exec(value)) {
    if (!identifierPolicy.hasBoundaryBefore(value, match.index)) continue;
    const matchEnd = match.index + match[0].length;
    const specificSafeSpan = spans.find(
      span => span.kind !== 'uri' && span.containsRange(match.index, matchEnd),
    );
    if (specificSafeSpan !== undefined) continue;

    const containingUri = spans.find(
      span => span.kind === 'uri' && span.containsRange(match.index, matchEnd),
    );
    if (
      containingUri === undefined ||
      spans.some(
        span =>
          span.kind !== 'uri' && span.end === match.index - 1 && value[match.index - 1] === ':',
      ) ||
      isHardLocalTailBoundary(
        value,
        match.index - 1,
        containingUri.start,
        containingUri.end,
        identifierPolicy,
        hardTailPunctuationPolicy,
      )
    ) {
      return true;
    }
  }
  return false;
};

const isNumericRatioSlash = (value: string, index: number): boolean =>
  /\d+(?:\.\d+)?%?\s*\)?\s*$/u.test(value.slice(0, index)) &&
  /^\s*\(?\s*\d+(?:\.\d+)?%?(?:$|[^A-Za-z0-9])/u.test(value.slice(index + 1));

const isDotRelativeSlash = (value: string, index: number): boolean =>
  /(?:^|[\s"'`(\[{=,:;])\.\.?$/u.test(value.slice(0, index));

const nextPathSegment = (value: string, index: number): string =>
  value
    .slice(index + 1)
    .match(/^([^/\\\s"'`?&#,;:()[\]{}<>|=]+)/u)?.[1]
    ?.toLocaleLowerCase('en-US') ?? '';

const delimitersAreBalanced = (value: string): boolean => {
  const stack: string[] = [];
  for (const character of value) {
    if (openingDelimiterPairs.has(character)) {
      stack.push(character);
      continue;
    }
    const opening = closingDelimiterPairs.get(character);
    if (opening === undefined) continue;
    if (stack.pop() !== opening) return false;
  }
  return stack.length === 0;
};

const isRepositoryRelativePrefixCharacter = (
  character: string,
  identifierPolicy: IdentifierContinuationPolicy,
): boolean =>
  identifierPolicy.contains(character) ||
  /^[.@+\/]$/u.test(character) ||
  openingDelimiterPairs.has(character) ||
  closingDelimiterPairs.has(character);

const hasRepositoryRelativePrefix = (
  value: string,
  index: number,
  identifierPolicy: IdentifierContinuationPolicy,
): boolean => {
  let start = index - 1;
  while (start >= 0 && !repositoryPrefixBreakPattern.test(value[start] ?? '')) start -= 1;
  const prefix = value.slice(start + 1, index);
  return (
    prefix.length > 0 &&
    !prefix.startsWith('/') &&
    delimitersAreBalanced(prefix) &&
    [...prefix].every(character => isRepositoryRelativePrefixCharacter(character, identifierPolicy))
  );
};

const closingDelimiterIsUnmatched = (
  value: string,
  boundaryIndex: number,
  spanStart: number,
): boolean => {
  const closing = value[boundaryIndex] ?? '';
  const opening = closingDelimiterPairs.get(closing);
  if (opening === undefined) return false;
  let depth = 0;
  for (let index = spanStart; index <= boundaryIndex; index += 1) {
    if (value[index] === opening) depth += 1;
    if (value[index] !== closing) continue;
    if (index === boundaryIndex) return depth === 0;
    if (depth > 0) depth -= 1;
  }
  return false;
};

const openingDelimiterIsUnmatched = (
  value: string,
  boundaryIndex: number,
  spanEnd: number,
): boolean => {
  const opening = value[boundaryIndex] ?? '';
  if (!openingDelimiterPairs.has(opening)) return false;
  const stack: string[] = [];
  for (let index = boundaryIndex; index < spanEnd; ) {
    const codePoint = value.codePointAt(index);
    if (codePoint === undefined) break;
    const character = String.fromCodePoint(codePoint);
    if (openingDelimiterPairs.has(character)) {
      stack.push(character);
    } else {
      const expectedOpening = closingDelimiterPairs.get(character);
      if (expectedOpening !== undefined) {
        if (stack[stack.length - 1] === expectedOpening) stack.pop();
        if (stack.length === 0) return false;
      }
    }
    index += character.length;
  }
  return true;
};

const codePointAtOrBefore = (
  value: string,
  index: number,
): { readonly character: string; readonly start: number } => {
  if (index < 0) return { character: '', start: index };
  const codeUnit = value.charCodeAt(index);
  if (
    codeUnit >= 0xdc00 &&
    codeUnit <= 0xdfff &&
    index > 0 &&
    value.charCodeAt(index - 1) >= 0xd800 &&
    value.charCodeAt(index - 1) <= 0xdbff
  ) {
    return { character: value.slice(index - 1, index + 1), start: index - 1 };
  }
  return { character: value[index] ?? '', start: index };
};

const isHardLocalTailBoundary = (
  value: string,
  boundaryIndex: number,
  spanStart: number,
  spanEnd: number,
  identifierPolicy: IdentifierContinuationPolicy,
  hardTailPunctuationPolicy: HardTailPunctuationPolicy,
): boolean => {
  if (boundaryIndex < spanStart) return false;
  const { character, start } = codePointAtOrBefore(value, boundaryIndex);
  if (identifierPolicy.contains(character)) return false;
  if (/[,;|]/u.test(character)) return true;
  if (openingDelimiterPairs.has(character)) {
    return openingDelimiterIsUnmatched(value, start, spanEnd);
  }
  if (closingDelimiterPairs.has(character)) {
    return closingDelimiterIsUnmatched(value, start, spanStart);
  }
  return hardTailPunctuationPolicy.contains(character);
};

const startsAbsoluteLocatorSyntax = (value: string, index: number): boolean => {
  const suffix = value.slice(index);
  return (
    suffix.startsWith('/') ||
    suffix.startsWith('\\') ||
    /^file:\//iu.test(suffix) ||
    /^[A-Za-z]:[\\/]/u.test(suffix)
  );
};

export class ExplicitLocalAssignmentPolicy {
  constructor(
    private readonly identifierPolicy: IdentifierContinuationPolicy = defaultIdentifierContinuationPolicy,
  ) {}

  contains(value: string, excludedSpans: readonly ReferenceSpan[]): boolean {
    localAssignmentPrefixPattern.lastIndex = 0;
    for (
      let match = localAssignmentPrefixPattern.exec(value);
      match;
      match = localAssignmentPrefixPattern.exec(value)
    ) {
      if (!this.identifierPolicy.hasBoundaryBefore(value, match.index)) continue;
      const valueStart = localAssignmentPrefixPattern.lastIndex;
      if (excludedSpans.some(span => span.containsRange(match.index, valueStart))) continue;
      if (startsAbsoluteLocatorSyntax(value, valueStart)) return true;
    }
    return false;
  }
}

const isUriStructuralSlash = (value: string, span: ReferenceSpan, index: number): boolean => {
  const separator = value.indexOf('://', span.start);
  if (separator < span.start) return false;
  if (index === separator + 1 || index === separator + 2) return true;
  return index === value.indexOf('/', separator + 3);
};

const spanContainsComposedLocalTail = (
  value: string,
  span: ReferenceSpan,
  specificSafeSpans: readonly ReferenceSpan[],
  identifierPolicy: IdentifierContinuationPolicy,
  hardTailPunctuationPolicy: HardTailPunctuationPolicy,
): boolean => {
  for (let index = span.start; index < span.end; index += 1) {
    if (!startsAbsoluteLocatorSyntax(value, index)) continue;
    if (specificSafeSpans.some(safeSpan => safeSpan.contains(index))) continue;
    if (value[index] === '\\' && value[index - 1] === '\\') continue;
    if (span.kind === 'query' && index === span.start) continue;
    if (span.kind === 'uri' && value[index] === '/' && isUriStructuralSlash(value, span, index)) {
      continue;
    }
    if (
      value[index - 1] === ':' &&
      specificSafeSpans.some(safeSpan => safeSpan.end === index - 1)
    ) {
      return true;
    }
    if (
      isHardLocalTailBoundary(
        value,
        index - 1,
        span.start,
        span.end,
        identifierPolicy,
        hardTailPunctuationPolicy,
      )
    ) {
      return true;
    }
  }
  return false;
};

export class BoundedLocalLocatorPolicy {
  constructor(
    private readonly identifierPolicy: IdentifierContinuationPolicy = defaultIdentifierContinuationPolicy,
    private readonly spanScanner = new ReferenceSpanScanner(identifierPolicy),
    private readonly assignmentPolicy = new ExplicitLocalAssignmentPolicy(identifierPolicy),
    private readonly hardTailPunctuationPolicy: HardTailPunctuationPolicy = defaultHardTailPunctuationPolicy,
  ) {}

  classify(value: string): LocatorDecision {
    const { fileParameters, patterns, queries, uris } = this.spanScanner.scan(value);
    const protectedSpans = [...fileParameters, ...patterns, ...uris];

    if (this.assignmentPolicy.contains(value, [...fileParameters, ...patterns])) {
      return new LocatorDecision('prohibited_local_locator', true);
    }
    if (
      hasMatchOutsideSpans(
        value,
        /file:\/+[^\s"'`]*/iu,
        protectedSpans,
        this.identifierPolicy,
        this.hardTailPunctuationPolicy,
      ) ||
      hasMatchOutsideSpans(
        value,
        /[A-Za-z]:[\\/]/u,
        protectedSpans,
        this.identifierPolicy,
        this.hardTailPunctuationPolicy,
      ) ||
      hasMatchOutsideSpans(
        value,
        /\\\\[^\\/\s"'`]+[\\/]/u,
        protectedSpans,
        this.identifierPolicy,
        this.hardTailPunctuationPolicy,
      ) ||
      hasMatchOutsideSpans(
        value,
        /\\(?!\\)[^\\/\s"'`]+[\\/]/u,
        protectedSpans,
        this.identifierPolicy,
        this.hardTailPunctuationPolicy,
      )
    ) {
      return new LocatorDecision('prohibited_local_locator', true);
    }

    const specificSafeSpans = [...fileParameters, ...patterns];
    if (
      uris.some(span =>
        spanContainsComposedLocalTail(
          value,
          span,
          specificSafeSpans,
          this.identifierPolicy,
          this.hardTailPunctuationPolicy,
        ),
      )
    ) {
      return new LocatorDecision('prohibited_local_locator', true);
    }
    if (
      queries.some(span =>
        spanContainsComposedLocalTail(
          value,
          span,
          specificSafeSpans,
          this.identifierPolicy,
          this.hardTailPunctuationPolicy,
        ),
      )
    ) {
      return new LocatorDecision('prohibited_local_locator', true);
    }

    const nonLocalSpans = [...fileParameters, ...patterns, ...queries];
    for (let index = 0; index < value.length; index += 1) {
      if (value[index] !== '/') continue;

      const uriSpan = uris.find(span => span.contains(index));
      if (uriSpan !== undefined) {
        continue;
      }
      const nonLocalSpan = nonLocalSpans.find(span => span.contains(index));
      if (nonLocalSpan !== undefined) {
        continue;
      }
      if (isNumericRatioSlash(value, index) || isDotRelativeSlash(value, index)) continue;

      const previous = codePointAtOrBefore(value, index - 1).character;
      if (previous === '/') return new LocatorDecision('prohibited_local_locator', true);
      if (this.identifierPolicy.contains(previous)) continue;
      if (
        closingDelimiterPairs.has(previous) &&
        hasRepositoryRelativePrefix(value, index, this.identifierPolicy)
      ) {
        continue;
      }
      if (knownLocalRoots.has(nextPathSegment(value, index))) {
        return new LocatorDecision('prohibited_local_locator', true);
      }
      if (hasRepositoryRelativePrefix(value, index, this.identifierPolicy)) continue;
      return new LocatorDecision('prohibited_local_locator', true);
    }

    return new LocatorDecision('safe_non_local_reference', false);
  }
}
