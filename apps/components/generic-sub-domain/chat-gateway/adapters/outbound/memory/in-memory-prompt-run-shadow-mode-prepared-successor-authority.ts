import type {
  PromptRunShadowModeContinuationCorrelation,
  PromptRunShadowModePreparedSuccessorClaimant,
  PromptRunShadowModePreparedSuccessorGeneration,
  PromptRunShadowModePreparedSuccessorIssueMaterial,
  PromptRunShadowModePreparedSuccessorIssuer,
  PromptRunShadowModePreparedSuccessorMaterial,
  PromptRunShadowModePreparedSuccessorReceipt,
} from '../../../application/ports/outbound/run/prompt-run-shadow-mode-binding-registry.js';

/** Bounded process-local authority; its issuer facade is reserved for the continuation owner. */
export class InMemoryPromptRunShadowModePreparedSuccessorAuthority
  implements
    PromptRunShadowModePreparedSuccessorIssuer,
    PromptRunShadowModePreparedSuccessorClaimant
{
  private readonly materials = new Map<
    PromptRunShadowModePreparedSuccessorReceipt,
    PromptRunShadowModePreparedSuccessorMaterial
  >();

  constructor(private readonly capacity = 256) {
    if (!Number.isSafeInteger(capacity) || capacity <= 0 || capacity > 4_096) {
      throw new Error('shadow prepared successor capacity invalid');
    }
  }

  issue(
    input: PromptRunShadowModePreparedSuccessorIssueMaterial,
  ): PromptRunShadowModePreparedSuccessorReceipt {
    const material = copyMaterial(input);
    if (this.materials.size >= this.capacity) {
      const oldest = this.materials.keys().next().value;
      if (oldest !== undefined) this.materials.delete(oldest);
    }
    const receipt = Object.freeze({}) as PromptRunShadowModePreparedSuccessorReceipt;
    this.materials.set(receipt, material);
    return receipt;
  }

  claim<T>(
    receipt: PromptRunShadowModePreparedSuccessorReceipt,
    accept: (material: PromptRunShadowModePreparedSuccessorMaterial) => T,
  ): T {
    const material = this.materials.get(receipt);
    if (material === undefined) throw new Error('shadow prepared successor receipt invalid');
    if (typeof accept !== 'function') throw new Error('shadow prepared successor acceptor invalid');
    this.materials.delete(receipt);
    return accept(material);
  }
}

function copyMaterial(
  input: PromptRunShadowModePreparedSuccessorIssueMaterial,
): PromptRunShadowModePreparedSuccessorMaterial {
  exactObject(input, ['request', 'correlation']);
  exactObject(
    input.request,
    ['requestRefId', 'teamId', 'userId', 'content'],
    ['taskRefId', 'candidateWorkspacePath'],
  );
  const correlation = copyCorrelation(input.correlation);
  const requestRefId = stableRef(input.request.requestRefId, 'successor request');
  const taskRefId = optionalRef(input.request.taskRefId, 'successor task');
  const teamId = stableRef(input.request.teamId, 'team');
  const userId = stableRef(input.request.userId, 'user');
  if (
    requestRefId !== correlation.successorRequestRefId ||
    taskRefId !== correlation.successorTaskRefId ||
    teamId !== correlation.claimedPrincipal.claimedTeamId ||
    userId !== correlation.claimedPrincipal.claimedUserId ||
    typeof input.request.content !== 'string'
  ) {
    throw new Error('shadow prepared successor request mismatch');
  }
  const candidateWorkspacePath = optionalText(
    input.request.candidateWorkspacePath,
    'workspace path',
  );
  const generation = Object.freeze({}) as PromptRunShadowModePreparedSuccessorGeneration;
  return Object.freeze({
    generation,
    request: Object.freeze({
      requestRefId,
      ...(taskRefId === undefined ? {} : { taskRefId }),
      teamId,
      userId,
      content: input.request.content,
      ...(candidateWorkspacePath === undefined ? {} : { candidateWorkspacePath }),
    }),
    correlation,
  });
}

function copyCorrelation(
  input: PromptRunShadowModeContinuationCorrelation,
): PromptRunShadowModeContinuationCorrelation {
  exactObject(
    input,
    [
      'originalRequestRefId',
      'successorRequestRefId',
      'claimedPrincipal',
      'coordinationId',
      'originalOrchestratorRunId',
      'subAgentRunId',
    ],
    ['successorTaskRefId'],
  );
  exactObject(input.claimedPrincipal, ['connectionId', 'claimedTeamId', 'claimedUserId']);
  const successorTaskRefId = optionalRef(input.successorTaskRefId, 'successor task');
  return Object.freeze({
    originalRequestRefId: stableRef(input.originalRequestRefId, 'original request'),
    successorRequestRefId: stableRef(input.successorRequestRefId, 'successor request'),
    ...(successorTaskRefId === undefined ? {} : { successorTaskRefId }),
    claimedPrincipal: Object.freeze({
      connectionId: stableRef(input.claimedPrincipal.connectionId, 'connection'),
      claimedTeamId: stableRef(input.claimedPrincipal.claimedTeamId, 'claimed team'),
      claimedUserId: stableRef(input.claimedPrincipal.claimedUserId, 'claimed user'),
    }),
    coordinationId: stableRef(input.coordinationId, 'coordination'),
    originalOrchestratorRunId: stableRef(
      input.originalOrchestratorRunId,
      'original orchestrator run',
    ),
    subAgentRunId: stableRef(input.subAgentRunId, 'sub-agent run'),
  });
}

function exactObject(
  value: unknown,
  required: readonly string[],
  optional: readonly string[] = [],
) {
  if (
    value === null ||
    typeof value !== 'object' ||
    Object.getPrototypeOf(value) !== Object.prototype
  ) {
    throw new Error('shadow prepared successor material invalid');
  }
  const allowed = [...required, ...optional];
  const keys = Reflect.ownKeys(value);
  const descriptors = Object.getOwnPropertyDescriptors(value);
  if (
    required.some(key => !keys.includes(key)) ||
    keys.some(key => {
      if (typeof key !== 'string' || !allowed.includes(key)) return true;
      const descriptor = descriptors[key];
      return descriptor === undefined || !('value' in descriptor) || descriptor.enumerable !== true;
    })
  ) {
    throw new Error('shadow prepared successor material invalid');
  }
}

function stableRef(value: unknown, label: string): string {
  if (typeof value !== 'string' || !/^[a-z0-9][a-z0-9:._-]{0,159}$/i.test(value)) {
    throw new Error(`shadow prepared successor ${label} invalid`);
  }
  return value;
}

function optionalRef(value: unknown, label: string): string | undefined {
  return value === undefined ? undefined : stableRef(value, label);
}

function optionalText(value: unknown, label: string): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new Error(`shadow prepared successor ${label} invalid`);
  }
  return value;
}
