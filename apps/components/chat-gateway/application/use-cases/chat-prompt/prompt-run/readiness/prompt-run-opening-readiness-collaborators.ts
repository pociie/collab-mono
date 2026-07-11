import type {
  RouteInstructionRequest,
} from '../../../../ports/inbound/chat-conversation-use-case-ports.js';
import type {
  WorkspaceRootResolver,
} from '../../../../ports/outbound/workspace/workspace-root-resolver.js';
import type {
  ContinuablePromptRequests,
} from '../context/context-evidence-continuation.js';
import {
  gatewayReferenceId,
} from '../../support/gateway-reference-id.js';
import {
  emptyPromptRunWorkflowContextProvider,
  type PromptRunWorkflowContextProvider,
} from './prompt-run-workflow-context.js';

export interface PromptRunRequestIdProvider {
  (): string;
}

export interface PromptRunOpeningReadinessContext {
  readonly workspaceRootResolver: WorkspaceRootResolver;
  readonly routeInstructionRequest: RouteInstructionRequest;
  readonly continuableRequests: ContinuablePromptRequests;
  readonly requestId: PromptRunRequestIdProvider;
  readonly workflowContextProvider: PromptRunWorkflowContextProvider;
}

export interface PromptRunOpeningReadinessContextInput {
  readonly workspaceRootResolver: WorkspaceRootResolver;
  readonly routeInstructionRequest: RouteInstructionRequest;
  readonly continuableRequests: ContinuablePromptRequests;
  readonly requestId?: PromptRunRequestIdProvider;
  readonly workflowContextProvider?: PromptRunWorkflowContextProvider;
}

const systemPromptRunRequestId = (): string =>
  gatewayReferenceId('req');

export const createPromptRunOpeningReadinessContext = (
  input: PromptRunOpeningReadinessContextInput,
): PromptRunOpeningReadinessContext => ({
  workspaceRootResolver: input.workspaceRootResolver,
  routeInstructionRequest: input.routeInstructionRequest,
  continuableRequests: input.continuableRequests,
  requestId: input.requestId ?? systemPromptRunRequestId,
  workflowContextProvider: input.workflowContextProvider ?? emptyPromptRunWorkflowContextProvider,
});
