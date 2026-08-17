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

const knownLocalRoot = String.raw`(?:Users|etc|home|mnt|opt|private|root|tmp|var|workspace|사용자|使用者)`;
const directLocalLocatorPattern = new RegExp(
  String.raw`^(?:file:\/+|\/)${knownLocalRoot}(?:\/|$)|^[A-Za-z]:[\\/]|^\\{1,2}[^\\/\s]+[\\/]`,
  'iu',
);
const explicitLocalAssignmentPattern = new RegExp(
  String.raw`(?:^|[^\p{L}\p{N}])(?:cwd|dir|directory|file|filepath|home|local|path|root|uri)\s*=\s*(?:file:\/+|\/${knownLocalRoot}(?:\/|$)|[A-Za-z]:[\\/]|\\{1,2}[^\\/\s]+[\\/])`,
  'iu',
);
const hardTailLocalLocatorPattern = new RegExp(
  String.raw`[,;|，；。：！？]\/${knownLocalRoot}(?:\/|$)`,
  'iu',
);

export class BoundedLocalLocatorPolicy {
  classify(value: string): LocatorDecision {
    const prohibited =
      directLocalLocatorPattern.test(value) ||
      explicitLocalAssignmentPattern.test(value) ||
      hardTailLocalLocatorPattern.test(value);
    return prohibited
      ? new LocatorDecision('prohibited_local_locator', true)
      : new LocatorDecision('safe_non_local_reference', false);
  }
}
