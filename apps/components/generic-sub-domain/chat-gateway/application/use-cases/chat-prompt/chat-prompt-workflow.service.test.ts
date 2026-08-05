import { describe, expect, it, vi } from 'vitest';
import type { ContextEvidenceContinuationCommand } from '../../../domain/coordination/index.js';
import {
  PromptRunContextEvidenceContinuation,
  type PromptRunRequestRef,
} from '../../../domain/prompt-run/index.js';
import type { ChatPromptClientConnectionPort } from '../../ports/client/chat-client-port.js';
import type {
  SubmittedPromptRequest,
  SubmitPromptRequest,
} from '../../ports/inbound/prompt-submission-use-case-ports.js';
import type { ReplyErrorPublisher } from '../../ports/outbound/publisher/chat-prompt-client-publisher.js';
import { ChatPromptWorkflowService } from './chat-prompt-workflow.service.js';
import type { ContinuablePromptRequests } from './prompt-run/context/context-evidence-continuation.js';
import {
  PromptRunShadowModeContinuationTransferCoordinator,
  type PromptRunShadowModeReservedSubmissionFacts,
  type PromptRunShadowModeContinuationTransferReady,
  type PromptRunShadowModeReservedSubmissionCarrier,
} from './prompt-run/context/prompt-run-shadow-mode-continuation-transfer-coordinator.js';
import type { PromptRunSubmissionWorkflows } from './prompt-run/submission/prompt-run-submission-workflows.service.js';

const requestRef: PromptRunRequestRef = {
  id: 'req-1',
  label: 'Original request',
  excerpt: 'Write docs',
};

const originalRequest: SubmitPromptRequest = {
  teamId: 'team-1',
  userId: 'user-1',
  content: 'Write docs',
  workspacePath: '/workspace',
  requestRef,
  history: [{ role: 'user', content: 'Write docs' }],
  taskRef: { id: 'task-1', label: 'Task', status: 'queued' },
};

const command: ContextEvidenceContinuationCommand = {
  kind: 'resume_with_context_evidence',
  status: 'ready',
  requestRefId: 'req-1',
  orchestratorRunId: 'orch-1',
  subAgentRunId: 'sub-1',
  coordinationId: 'coord-1',
  evidenceKind: 'coordination_response',
  loadedContext: [
    {
      kind: 'coordination_response',
      label: 'User response',
      excerpt: 'Use the supplied evidence',
      sourceRef: 'coord-1',
    },
  ],
};

const client = {
  id: 'socket-1',
  emit: vi.fn(),
} as ChatPromptClientConnectionPort;

function carrier(): PromptRunShadowModeReservedSubmissionCarrier {
  return Object.freeze({}) as PromptRunShadowModeReservedSubmissionCarrier;
}

function setup(transfer: PromptRunShadowModeContinuationTransferReady) {
  let continuableRequests: ContinuablePromptRequests | undefined;
  const send = vi.fn(async () => undefined);
  const sendReservedContinuation = vi.fn(async () => undefined);
  const create = vi.fn((requests: ContinuablePromptRequests) => {
    continuableRequests = requests;
    return { send, sendReservedContinuation };
  });
  const submissions = { create } as unknown as PromptRunSubmissionWorkflows;
  const prepareReady = vi.fn(() => transfer);
  const continuationTransfers = {
    prepareReady,
  } as unknown as PromptRunShadowModeContinuationTransferCoordinator;
  const replyError = vi.fn();
  const clientPublisher = { replyError } as ReplyErrorPublisher;
  const service = new ChatPromptWorkflowService(
    clientPublisher,
    submissions,
    continuationTransfers,
  );

  return {
    service,
    create,
    send,
    sendReservedContinuation,
    prepareReady,
    replyError,
    requests() {
      if (continuableRequests === undefined) {
        throw new Error('continuable requests were not exposed through submission creation');
      }
      return continuableRequests;
    },
  };
}

async function exposeRequests(
  context: ReturnType<typeof setup>,
): Promise<ContinuablePromptRequests> {
  await context.service.send(client, originalRequest);
  const requests = context.requests();
  context.create.mockClear();
  context.send.mockClear();
  context.sendReservedContinuation.mockClear();
  context.prepareReady.mockClear();
  context.replyError.mockClear();
  return requests;
}

async function rememberOriginal(
  context: ReturnType<typeof setup>,
): Promise<ContinuablePromptRequests> {
  const requests = await exposeRequests(context);
  requests.remember({
    requestRef,
    request: originalRequest,
    workspacePath: '/workspace',
  });
  return requests;
}

function transferInputFrom(prepareReady: ReturnType<typeof vi.fn>): {
  readonly command: ContextEvidenceContinuationCommand;
  readonly request: SubmittedPromptRequest;
  readonly connectionId: string;
} {
  const input = prepareReady.mock.calls[0]?.[0] as
    | {
        readonly command: ContextEvidenceContinuationCommand;
        readonly request: SubmittedPromptRequest;
        readonly connectionId: string;
      }
    | undefined;
  if (input === undefined) throw new Error('prepared request was not captured');
  return input;
}

describe('ChatPromptWorkflowService', () => {
  it('preserves the public send path without consulting continuation transfer', async () => {
    const context = setup({ lane: 'ordinary' });
    const requestKeys = Reflect.ownKeys(originalRequest);

    await context.service.send(client, originalRequest);

    expect(context.create).toHaveBeenCalledTimes(1);
    expect(context.send).toHaveBeenCalledWith(client, originalRequest);
    expect(context.sendReservedContinuation).not.toHaveBeenCalled();
    expect(context.prepareReady).not.toHaveBeenCalled();
    expect(context.replyError).not.toHaveBeenCalled();
    expect(Reflect.ownKeys(originalRequest)).toEqual(requestKeys);
  });

  it('prepares once and preserves the missing-original rejection without transfer or submission', async () => {
    const context = setup({ lane: 'ordinary' });
    const requests = await exposeRequests(context);
    const prepareContinuation = vi.spyOn(requests, 'prepareContinuation');

    await expect(context.service.resumeWithContextEvidence(client, command)).resolves.toBe(false);

    expect(prepareContinuation).toHaveBeenCalledTimes(1);
    expect(prepareContinuation).toHaveBeenCalledWith(command);
    expect(context.prepareReady).not.toHaveBeenCalled();
    expect(context.create).not.toHaveBeenCalled();
    expect(context.send).not.toHaveBeenCalled();
    expect(context.sendReservedContinuation).not.toHaveBeenCalled();
    expect(context.replyError).toHaveBeenCalledWith(client, {
      message: PromptRunContextEvidenceContinuation.missingOriginalRequestMessage(),
      requestRef: {
        id: 'req-1',
        label: 'Continuation',
        excerpt: 'coord-1',
      },
    });
  });

  it('passes the exact command, ready request, and current connection through the ordinary lane', async () => {
    const context = setup({ lane: 'ordinary' });
    const requests = await rememberOriginal(context);
    const prepareContinuation = vi.spyOn(requests, 'prepareContinuation');

    await expect(context.service.resumeWithContextEvidence(client, command)).resolves.toBe(true);

    const transferInput = transferInputFrom(context.prepareReady);
    const readyRequest = transferInput.request;
    expect(prepareContinuation).toHaveBeenCalledTimes(1);
    expect(prepareContinuation.mock.calls[0]?.[0]).toBe(command);
    expect(context.prepareReady).toHaveBeenCalledTimes(1);
    expect(transferInput.command).toBe(command);
    expect(transferInput.connectionId).toBe(client.id);
    expect(context.create).toHaveBeenCalledTimes(1);
    expect(context.send).toHaveBeenCalledTimes(1);
    expect(context.send.mock.calls[0]?.[0]).toBe(client);
    expect(context.send.mock.calls[0]?.[1]).toBe(readyRequest);
    expect(context.sendReservedContinuation).not.toHaveBeenCalled();
    expect(context.replyError).not.toHaveBeenCalled();
  });

  it('passes the same ready request and opaque carrier through the reserved lane', async () => {
    const reservedCarrier = carrier();
    const context = setup({ lane: 'reserved', carrier: reservedCarrier });
    const requests = await rememberOriginal(context);
    const prepareContinuation = vi.spyOn(requests, 'prepareContinuation');

    await expect(context.service.resumeWithContextEvidence(client, command)).resolves.toBe(true);

    const transferInput = transferInputFrom(context.prepareReady);
    const readyRequest = transferInput.request;
    expect(prepareContinuation).toHaveBeenCalledTimes(1);
    expect(prepareContinuation.mock.calls[0]?.[0]).toBe(command);
    expect(transferInput.command).toBe(command);
    expect(transferInput.connectionId).toBe(client.id);
    expect(context.create).toHaveBeenCalledTimes(1);
    expect(context.send).not.toHaveBeenCalled();
    expect(context.sendReservedContinuation).toHaveBeenCalledTimes(1);
    expect(context.sendReservedContinuation.mock.calls[0]?.[0]).toBe(client);
    expect(context.sendReservedContinuation.mock.calls[0]?.[1]).toBe(readyRequest);
    expect(context.sendReservedContinuation.mock.calls[0]?.[2]).toBe(reservedCarrier);
    expect(context.replyError).not.toHaveBeenCalled();
  });

  it('keeps an opaque denial-only carrier on the reserved entry instead of falling back', async () => {
    const denialOnlyCarrier = carrier();
    const context = setup({ lane: 'reserved', carrier: denialOnlyCarrier });
    const requests = await rememberOriginal(context);
    const prepareContinuation = vi.spyOn(requests, 'prepareContinuation');

    await expect(context.service.resumeWithContextEvidence(client, command)).resolves.toBe(true);

    const transferInput = transferInputFrom(context.prepareReady);
    const readyRequest = transferInput.request;
    expect(prepareContinuation).toHaveBeenCalledTimes(1);
    expect(prepareContinuation.mock.calls[0]?.[0]).toBe(command);
    expect(context.prepareReady).toHaveBeenCalledTimes(1);
    expect(transferInput.command).toBe(command);
    expect(transferInput.connectionId).toBe(client.id);
    expect(context.send).not.toHaveBeenCalled();
    expect(context.sendReservedContinuation).toHaveBeenCalledTimes(1);
    expect(context.sendReservedContinuation.mock.calls[0]?.[1]).toBe(readyRequest);
    expect(context.sendReservedContinuation.mock.calls[0]?.[2]).toBe(denialOnlyCarrier);
    expect(context.replyError).not.toHaveBeenCalled();
  });

  it('carries one exact ready request through the real coordinator and reserved submission claim', async () => {
    let requests: ContinuablePromptRequests | undefined;
    let preparedRequest: SubmittedPromptRequest | undefined;
    let submittedRequest: SubmittedPromptRequest | undefined;
    let claimedFacts: PromptRunShadowModeReservedSubmissionFacts | undefined;
    const reservationClaim = Object.freeze({});
    const preparedReceipt = Object.freeze({});
    const claimedPrincipal = Object.freeze({
      connectionId: client.id,
      claimedTeamId: originalRequest.teamId,
      claimedUserId: originalRequest.userId,
    });
    const lifetimeOwner = {
      reserveForContinuation: vi.fn(),
      consumeReservedContinuation: vi.fn(),
      abandonReservedContinuation: vi.fn(),
      claimReservedContinuation: vi.fn(
        (input: {
          readonly accept: (facts: {
            readonly claim: object;
            readonly claimedPrincipal: typeof claimedPrincipal;
            readonly requestRefId: string;
            readonly taskRefId?: string;
            readonly expiresAt: number;
          }) => unknown;
        }) =>
          Object.freeze({
            status: 'reserved_claimed' as const,
            disposition: 'suppress_ordinary_candidate' as const,
            value: input.accept(
              Object.freeze({
                claim: reservationClaim,
                claimedPrincipal,
                requestRefId: originalRequest.requestRef.id,
                taskRefId: originalRequest.taskRef?.id,
                expiresAt: Date.now() + 30_000,
              }),
            ),
          }),
      ),
    };
    const preparedOwner = {
      issueFromReady: vi.fn(
        (input: {
          readonly command: ContextEvidenceContinuationCommand;
          readonly request: SubmittedPromptRequest;
        }) => {
          preparedRequest = input.request;
          return Object.freeze({
            receipt: preparedReceipt,
            correlation: Object.freeze({
              originalRequestRefId: input.command.requestRefId,
              successorRequestRefId: input.request.requestRef.id,
              successorTaskRefId: input.request.taskRef?.id,
              claimedPrincipal,
              coordinationId: input.command.coordinationId,
              originalOrchestratorRunId: input.command.orchestratorRunId,
              subAgentRunId: input.command.subAgentRunId,
            }),
          });
        },
      ),
    };
    const coordinator = new PromptRunShadowModeContinuationTransferCoordinator(
      lifetimeOwner as never,
      preparedOwner as never,
      { issue: vi.fn() } as never,
      { authorize: vi.fn() } as never,
    );
    const ordinarySend = vi.fn(async () => undefined);
    const reservedSend = vi.fn(
      async (
        connection: ChatPromptClientConnectionPort,
        request: SubmittedPromptRequest,
        reservedCarrier: PromptRunShadowModeReservedSubmissionCarrier,
      ) => {
        submittedRequest = request;
        const claim = coordinator.claimForSubmission({
          carrier: reservedCarrier,
          request,
          connectionId: connection.id,
          accept: facts => {
            claimedFacts = facts;
            return undefined;
          },
        });
        expect(claim.status).toBe('claimed');
      },
    );
    const submissions = {
      create: vi.fn((continuableRequests: ContinuablePromptRequests) => {
        requests = continuableRequests;
        return { send: ordinarySend, sendReservedContinuation: reservedSend };
      }),
    } as unknown as PromptRunSubmissionWorkflows;
    const service = new ChatPromptWorkflowService(
      { replyError: vi.fn() } as ReplyErrorPublisher,
      submissions,
      coordinator,
    );

    await service.send(client, originalRequest);
    if (requests === undefined) throw new Error('continuable requests were not captured');
    requests.remember({ requestRef, request: originalRequest, workspacePath: '/workspace' });
    ordinarySend.mockClear();
    const prepareContinuation = vi.spyOn(requests, 'prepareContinuation');

    await expect(service.resumeWithContextEvidence(client, command)).resolves.toBe(true);

    expect(prepareContinuation).toHaveBeenCalledTimes(1);
    expect(lifetimeOwner.claimReservedContinuation).toHaveBeenCalledTimes(1);
    expect(preparedOwner.issueFromReady).toHaveBeenCalledTimes(1);
    expect(reservedSend).toHaveBeenCalledTimes(1);
    expect(ordinarySend).not.toHaveBeenCalled();
    expect(preparedRequest).toBeDefined();
    expect(submittedRequest).toBe(preparedRequest);
    expect(claimedFacts?.reservationClaim).toBe(reservationClaim);
    expect(claimedFacts?.preparedReceipt).toBe(preparedReceipt);
    expect(claimedFacts?.correlation.claimedPrincipal).toBe(claimedPrincipal);
  });
});
