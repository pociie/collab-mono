import type { ContextEvidenceContinuationCommand } from '../../../../../domain/coordination/index.js';
import type { SubmittedPromptRequest } from '../../../../ports/inbound/prompt-submission-use-case-ports.js';
import type {
  PromptRunShadowModeClaimedPrincipal,
  PromptRunShadowModeContinuationCorrelation,
  PromptRunShadowModePreparedSuccessorIssuer,
  PromptRunShadowModePreparedSuccessorReceipt,
} from '../../../../ports/outbound/run/prompt-run-shadow-mode-binding-registry.js';

export interface PromptRunShadowModePreparedSuccessorProof {
  readonly receipt: PromptRunShadowModePreparedSuccessorReceipt;
  readonly correlation: PromptRunShadowModeContinuationCorrelation;
}

interface IssuePreparedSuccessorFromReadyInput {
  readonly command: ContextEvidenceContinuationCommand;
  readonly request: SubmittedPromptRequest;
  readonly claimedPrincipal: PromptRunShadowModeClaimedPrincipal;
}

/** Dormant owner: only an already materialized actual ready request can mint this proof. */
export class PromptRunShadowModePreparedSuccessorOwner {
  constructor(private readonly issuer: PromptRunShadowModePreparedSuccessorIssuer) {}

  issueFromReady(
    input: IssuePreparedSuccessorFromReadyInput,
  ): PromptRunShadowModePreparedSuccessorProof | undefined {
    try {
      exactObject(input, ['command', 'request', 'claimedPrincipal']);
      const command = exactCommand(input.command);
      const request = exactReadyRequest(input.request);
      const claimedPrincipal = copyPrincipal(input.claimedPrincipal);
      if (
        request.requestRefId !== command.requestRefId ||
        request.teamId !== claimedPrincipal.claimedTeamId ||
        request.userId !== claimedPrincipal.claimedUserId
      ) {
        throw new Error('shadow prepared successor request mismatch');
      }
      const correlation: PromptRunShadowModeContinuationCorrelation = Object.freeze({
        originalRequestRefId: command.requestRefId,
        successorRequestRefId: request.requestRefId,
        ...(request.taskRefId === undefined ? {} : { successorTaskRefId: request.taskRefId }),
        claimedPrincipal,
        coordinationId: command.coordinationId,
        originalOrchestratorRunId: command.orchestratorRunId,
        subAgentRunId: command.subAgentRunId,
      });
      const receipt = this.issuer.issue({
        request,
        correlation,
      });
      return Object.freeze({ receipt, correlation });
    } catch {
      return undefined;
    }
  }
}

function exactReadyRequest(request: SubmittedPromptRequest): {
  readonly requestRefId: string;
  readonly taskRefId?: string;
  readonly teamId: string;
  readonly userId: string;
  readonly content: string;
  readonly candidateWorkspacePath?: string;
} {
  exactObject(
    request,
    ['teamId', 'userId', 'content', 'requestRef', 'history'],
    [
      'providerId',
      'model',
      'reasoningEffort',
      'attachments',
      'contextRefs',
      'workspacePath',
      'taskRef',
    ],
  );
  exactObject(request.requestRef, ['id', 'label', 'excerpt']);
  const requestRefId = stableRef(request.requestRef.id, 'successor request');
  if (
    typeof request.requestRef.label !== 'string' ||
    typeof request.requestRef.excerpt !== 'string'
  ) {
    throw new Error('shadow prepared successor request ref invalid');
  }
  let taskRefId: string | undefined;
  if (request.taskRef !== undefined) {
    exactObject(request.taskRef, ['id', 'label'], ['status']);
    taskRefId = stableRef(request.taskRef.id, 'successor task');
    if (
      typeof request.taskRef.label !== 'string' ||
      (request.taskRef.status !== undefined &&
        !['queued', 'running', 'completed', 'failed'].includes(request.taskRef.status))
    ) {
      throw new Error('shadow prepared successor task invalid');
    }
  }
  const teamId = stableRef(request.teamId, 'team');
  const userId = stableRef(request.userId, 'user');
  if (typeof request.content !== 'string') {
    throw new Error('shadow prepared successor content invalid');
  }
  const candidateWorkspacePath = optionalText(request.workspacePath, 'workspace path');
  return Object.freeze({
    requestRefId,
    ...(taskRefId === undefined ? {} : { taskRefId }),
    teamId,
    userId,
    content: request.content,
    ...(candidateWorkspacePath === undefined ? {} : { candidateWorkspacePath }),
  });
}

function exactCommand(
  command: ContextEvidenceContinuationCommand,
): ContextEvidenceContinuationCommand {
  exactObject(command, [
    'kind',
    'status',
    'requestRefId',
    'orchestratorRunId',
    'subAgentRunId',
    'coordinationId',
    'evidenceKind',
    'loadedContext',
  ]);
  if (
    command.kind !== 'resume_with_context_evidence' ||
    command.status !== 'ready' ||
    command.evidenceKind !== 'coordination_response' ||
    !Array.isArray(command.loadedContext)
  ) {
    throw new Error('shadow prepared successor command invalid');
  }
  stableRef(command.requestRefId, 'original request');
  stableRef(command.orchestratorRunId, 'original orchestrator run');
  stableRef(command.subAgentRunId, 'sub-agent run');
  const coordinationId = stableRef(command.coordinationId, 'coordination');
  for (const context of command.loadedContext) {
    exactObject(context, ['kind', 'label', 'excerpt', 'sourceRef']);
    if (
      context.kind !== 'coordination_response' ||
      typeof context.label !== 'string' ||
      typeof context.excerpt !== 'string' ||
      context.sourceRef !== coordinationId
    ) {
      throw new Error('shadow prepared successor context invalid');
    }
  }
  return command;
}

function copyPrincipal(
  principal: PromptRunShadowModeClaimedPrincipal,
): PromptRunShadowModeClaimedPrincipal {
  exactObject(principal, ['connectionId', 'claimedTeamId', 'claimedUserId']);
  return Object.freeze({
    connectionId: stableRef(principal.connectionId, 'connection'),
    claimedTeamId: stableRef(principal.claimedTeamId, 'claimed team'),
    claimedUserId: stableRef(principal.claimedUserId, 'claimed user'),
  });
}

function exactObject(
  value: unknown,
  required: readonly string[],
  optional: readonly string[] = [],
): void {
  if (
    value === null ||
    typeof value !== 'object' ||
    Object.getPrototypeOf(value) !== Object.prototype
  ) {
    throw new Error('shadow prepared successor input invalid');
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
    throw new Error('shadow prepared successor input invalid');
  }
}

function stableRef(value: unknown, label: string): string {
  if (typeof value !== 'string' || !/^[a-z0-9][a-z0-9:._-]{0,159}$/i.test(value)) {
    throw new Error(`shadow prepared successor ${label} invalid`);
  }
  return value;
}

function optionalText(value: unknown, label: string): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new Error(`shadow prepared successor ${label} invalid`);
  }
  return value;
}
