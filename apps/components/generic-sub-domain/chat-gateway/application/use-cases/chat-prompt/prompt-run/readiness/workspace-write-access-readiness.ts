import type {
  WorkspaceWriteAccessEvidence,
  WorkspaceWriteAccessResolutionInput,
  WorkspaceWriteAccessResolver,
} from '../../../../ports/outbound/workspace/workspace-write-access-resolver.js';
import type { WorkspaceWriteAuthoritySource } from '../../../../ports/outbound/workspace/workspace-write-authority-source.js';
import {
  WORKSPACE_WRITE_AUTHORITY_OPERATION,
  WORKSPACE_WRITE_AUTHORITY_POLICY_VERSION,
  type WorkspaceWriteAuthorityPreparationInput,
} from '../../../../../domain/prompt-run/workspace-edit/workspace-write-authority.js';

interface WorkspaceWriteAccessReadinessInput {
  readonly source?: WorkspaceWriteAuthoritySource;
}

interface AdmittedResolutionInput {
  readonly requestRefId: string;
  readonly principal: {
    readonly teamId: string;
    readonly userId: string;
  };
  readonly candidateRoot?: string;
  readonly observedAt: number;
}

const PRINCIPAL_KEYS = Object.freeze(['teamId', 'userId']);

function plainRecord(value: unknown): value is object {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }
  const prototype = Reflect.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function exactOwnDataRecord(
  value: unknown,
  requiredKeys: readonly string[],
  optionalKeys: readonly string[] = [],
  requireFrozen = false,
): value is object {
  if (!plainRecord(value) || (requireFrozen && !Object.isFrozen(value))) {
    return false;
  }
  const allowed = new Set([...requiredKeys, ...optionalKeys]);
  const keys = Reflect.ownKeys(value);
  if (
    keys.some(key => typeof key !== 'string' || !allowed.has(key)) ||
    requiredKeys.some(key => !keys.includes(key))
  ) {
    return false;
  }
  return keys.every(key => {
    const descriptor = Reflect.getOwnPropertyDescriptor(value, key);
    return descriptor !== undefined && 'value' in descriptor;
  });
}

function ownDataValue(value: object, key: string): unknown {
  const descriptor = Reflect.getOwnPropertyDescriptor(value, key);
  if (!descriptor || !('value' in descriptor)) {
    throw new TypeError('workspace write authority material is malformed');
  }
  return descriptor.value;
}

function nonBlankString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function finiteTimestamp(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function safelyInspectCandidateRoot(input: unknown): string | undefined {
  try {
    if (typeof input !== 'object' || input === null) return undefined;
    const descriptor = Reflect.getOwnPropertyDescriptor(input, 'candidateRoot');
    return descriptor && 'value' in descriptor && nonBlankString(descriptor.value)
      ? descriptor.value
      : undefined;
  } catch {
    return undefined;
  }
}

function snapshotResolutionInput(value: unknown): AdmittedResolutionInput | undefined {
  if (!exactOwnDataRecord(value, ['requestRefId', 'principal', 'observedAt'], ['candidateRoot'])) {
    return undefined;
  }
  const requestRefId = ownDataValue(value, 'requestRefId');
  const principal = ownDataValue(value, 'principal');
  const candidateRoot = ownDataValue(value, 'candidateRoot');
  const observedAt = ownDataValue(value, 'observedAt');
  if (
    !nonBlankString(requestRefId) ||
    !exactOwnDataRecord(principal, PRINCIPAL_KEYS) ||
    (candidateRoot !== undefined && !nonBlankString(candidateRoot)) ||
    !finiteTimestamp(observedAt)
  ) {
    return undefined;
  }
  const teamId = ownDataValue(principal, 'teamId');
  const userId = ownDataValue(principal, 'userId');
  if (!nonBlankString(teamId) || !nonBlankString(userId)) {
    return undefined;
  }
  return {
    requestRefId,
    principal: Object.freeze({ teamId, userId }),
    ...(candidateRoot === undefined ? {} : { candidateRoot }),
    observedAt,
  };
}

function unavailableEvidence(candidateRoot?: string): WorkspaceWriteAccessEvidence {
  return Object.freeze({
    hasWriteAccess: false,
    ...(candidateRoot === undefined ? {} : { workspacePath: candidateRoot }),
    source: 'unavailable',
    evidenceRefs: Object.freeze([]),
  });
}

export class WorkspaceWriteAccessReadiness implements WorkspaceWriteAccessResolver {
  private constructor(private readonly source?: WorkspaceWriteAuthoritySource) {}

  static from(input: WorkspaceWriteAccessReadinessInput = {}): WorkspaceWriteAccessReadiness {
    return new WorkspaceWriteAccessReadiness(input.source);
  }

  async resolve(input: WorkspaceWriteAccessResolutionInput): Promise<WorkspaceWriteAccessEvidence> {
    const candidateRoot = safelyInspectCandidateRoot(input);
    try {
      const snapshot = snapshotResolutionInput(input);
      if (!snapshot || !this.source) {
        return unavailableEvidence(candidateRoot);
      }
      const sourceInput: WorkspaceWriteAuthorityPreparationInput = Object.freeze({
        phase: 'prepare',
        policyVersion: WORKSPACE_WRITE_AUTHORITY_POLICY_VERSION,
        requestRefId: snapshot.requestRefId,
        principal: snapshot.principal,
        operation: WORKSPACE_WRITE_AUTHORITY_OPERATION,
        ...(snapshot.candidateRoot === undefined ? {} : { candidateRoot: snapshot.candidateRoot }),
        observedAt: snapshot.observedAt,
      });
      await this.source.prepare(sourceInput);
      return unavailableEvidence(snapshot.candidateRoot);
    } catch {
      return unavailableEvidence(candidateRoot);
    }
  }
}
