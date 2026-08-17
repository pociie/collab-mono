import { UnicodeConnectionProfile } from './unicode-connection-profile.js';

export {
  UnicodeConnectionProfile,
  type UnicodeConnectionCategory,
  type UnicodeConnectionProfileSnapshot,
} from './unicode-connection-profile.js';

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
