export const runtimeHandlePrefixes = [
  'ctx',
  'delivery',
  'dispatch',
  'msg',
  'run',
  'session',
  'task',
  'term',
  'worker',
] as const;

export type UnicodeConnectionCategory = 'letter' | 'mark' | 'number' | 'connector_punctuation';

export interface UnicodeConnectionProfileSnapshot {
  readonly revision: 'unicode-connection/v1';
  readonly categories: readonly UnicodeConnectionCategory[];
  readonly normalization: 'none';
}

const connectionCategories = Object.freeze([
  'letter',
  'mark',
  'number',
  'connector_punctuation',
] as const);

export class UnicodeConnectionProfile {
  isConnected(character: string): boolean {
    return [...character].length === 1 && /^[\p{L}\p{M}\p{N}\p{Pc}]$/u.test(character);
  }

  snapshot(): UnicodeConnectionProfileSnapshot {
    return Object.freeze({
      revision: 'unicode-connection/v1',
      categories: Object.freeze([...connectionCategories]),
      normalization: 'none',
    });
  }
}

export type RuntimeTokenClassification =
  | 'opaque_runtime_handle'
  | 'connected_vocabulary'
  | 'ordinary_vocabulary';

export type RuntimeTokenBoundary =
  | 'terminal'
  | 'hard_tail'
  | 'connected_suffix'
  | 'not_runtime_handle';

export interface RuntimeTokenDecisionSnapshot {
  readonly classification: RuntimeTokenClassification;
  readonly boundary: RuntimeTokenBoundary;
  readonly prohibited: boolean;
  readonly profileRevision: 'unicode-connection/v1';
}

export class RuntimeTokenDecision {
  constructor(
    readonly classification: RuntimeTokenClassification,
    readonly boundary: RuntimeTokenBoundary,
    readonly prohibited: boolean,
  ) {
    const expectedProhibited = classification === 'opaque_runtime_handle';
    const boundaryMatches =
      (classification === 'opaque_runtime_handle' &&
        (boundary === 'terminal' || boundary === 'hard_tail')) ||
      (classification === 'connected_vocabulary' && boundary === 'connected_suffix') ||
      (classification === 'ordinary_vocabulary' && boundary === 'not_runtime_handle');
    if (prohibited !== expectedProhibited || !boundaryMatches) {
      throw new Error('runtime token decision violates its classification invariant');
    }
    Object.freeze(this);
  }

  snapshot(): RuntimeTokenDecisionSnapshot {
    return Object.freeze({
      classification: this.classification,
      boundary: this.boundary,
      prohibited: this.prohibited,
      profileRevision: 'unicode-connection/v1',
    });
  }
}

const prefixPattern = runtimeHandlePrefixes.join('|');
const uuidCorePattern = new RegExp(
  `^(?:${prefixPattern})_[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}(.*)$`,
  'iu',
);
const compactCorePattern = new RegExp(`^(?:${prefixPattern})_[0-9a-f]{12,}(.*)$`, 'iu');

export class ComposedRuntimeTokenPolicy {
  constructor(private readonly connectionProfile = new UnicodeConnectionProfile()) {}

  classify(value: string): RuntimeTokenDecision {
    const tail = uuidCorePattern.exec(value)?.[1] ?? compactCorePattern.exec(value)?.[1];
    if (tail === undefined) {
      return new RuntimeTokenDecision('ordinary_vocabulary', 'not_runtime_handle', false);
    }
    if (tail.length === 0 || tail === '-') {
      return new RuntimeTokenDecision('opaque_runtime_handle', 'terminal', true);
    }
    const directBoundary = [...tail][0];
    const hyphenBoundary = tail.startsWith('-') ? [...tail.slice(1)][0] : undefined;
    if (
      (directBoundary !== undefined && this.connectionProfile.isConnected(directBoundary)) ||
      (hyphenBoundary !== undefined && this.connectionProfile.isConnected(hyphenBoundary))
    ) {
      return new RuntimeTokenDecision('connected_vocabulary', 'connected_suffix', false);
    }
    return new RuntimeTokenDecision('opaque_runtime_handle', 'hard_tail', true);
  }
}

export type LocatorClassification = 'prohibited_local_locator' | 'safe_non_local_reference';

export interface LocatorDecisionSnapshot {
  readonly classification: LocatorClassification;
  readonly prohibited: boolean;
  readonly policyRevision: 'bounded-local-locator/v1';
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
      policyRevision: 'bounded-local-locator/v1',
    });
  }
}

const absoluteLocatorSyntax = String.raw`(?:file:\/+|\/|[A-Za-z]:[\\/]|\\{1,2}[^\\/\s]+[\\/])`;
const directLocalLocatorPattern = new RegExp(String.raw`^${absoluteLocatorSyntax}`, 'iu');
const explicitLocalAssignmentPattern = new RegExp(
  String.raw`(?:^|[^\p{L}\p{N}])(?:cwd|dir|directory|file|filepath|home|local|path|root|uri)\s*[:=]\s*${absoluteLocatorSyntax}`,
  'iu',
);
const hardTailLocalLocatorPattern = new RegExp(
  String.raw`[,;|，；。：！？]\s*${absoluteLocatorSyntax}`,
  'iu',
);
const nonPosixAbsoluteLocatorPattern = new RegExp(
  String.raw`(?:^|[^\p{L}\p{N}])(?:file:\/+|[A-Za-z]:[\\/]|\\{1,2}[^\\/\s]+[\\/])`,
  'iu',
);
const protectedReferencePatterns = [
  /(?:https?|profile):\/\/[^\s"`]+/giu,
  /query\s*:\s*(?:next|redirect|return|route|target)\s*=\s*\/[^\s"`,;]*/giu,
] as const;
const closingDelimiterPairs = new Map([
  [')', '('],
  [']', '['],
  ['}', '{'],
  ['>', '<'],
  ['）', '（'],
  ['］', '［'],
  ['｝', '｛'],
  ['】', '【'],
]);

const maskProtectedReferences = (value: string): string => {
  const characters = [...value];
  for (const pattern of protectedReferencePatterns) {
    pattern.lastIndex = 0;
    for (let match = pattern.exec(value); match; match = pattern.exec(value)) {
      const start = [...value.slice(0, match.index)].length;
      const length = [...match[0]].length;
      characters.fill(' ', start, start + length);
    }
  }
  return characters.join('');
};

const hasBalancedRepositoryPrefix = (value: string, slashIndex: number): boolean => {
  const closing = value[slashIndex - 1];
  const opening = closingDelimiterPairs.get(closing ?? '');
  if (opening === undefined) return false;
  let depth = 0;
  for (let index = slashIndex - 1; index >= 0; index -= 1) {
    if (value[index] === closing) depth += 1;
    if (value[index] !== opening) continue;
    depth -= 1;
    if (depth === 0) return index > 0 && /[\p{L}\p{N}._@+-]/u.test(value[index - 1] ?? '');
  }
  return false;
};

const containsUnprotectedAbsoluteLocator = (value: string): boolean => {
  const unprotected = maskProtectedReferences(value);
  if (nonPosixAbsoluteLocatorPattern.test(unprotected)) return true;
  for (let index = 0; index < unprotected.length; index += 1) {
    if (unprotected[index] !== '/') continue;
    const prefix = unprotected.slice(0, index);
    if (/(?:^|[\s"'`([{=,:;])\.\.?$/u.test(prefix)) continue;
    if (/\d+(?:\.\d+)?%?\s*$/u.test(prefix) && /^\s*\d/u.test(unprotected.slice(index + 1))) {
      continue;
    }
    const previous = unprotected[index - 1] ?? '';
    if (/[\p{L}\p{N}]/u.test(previous) || hasBalancedRepositoryPrefix(unprotected, index)) {
      continue;
    }
    return true;
  }
  return false;
};

export class BoundedLocalLocatorPolicy {
  classify(value: string): LocatorDecision {
    const prohibited =
      directLocalLocatorPattern.test(value) ||
      explicitLocalAssignmentPattern.test(value) ||
      hardTailLocalLocatorPattern.test(value) ||
      containsUnprotectedAbsoluteLocator(value);
    return prohibited
      ? new LocatorDecision('prohibited_local_locator', true)
      : new LocatorDecision('safe_non_local_reference', false);
  }
}
