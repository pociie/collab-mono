import type { RouteInstructionRequest } from '../../../../ports/inbound/chat-conversation-use-case-ports.js';
import type { WorkspaceRootResolver } from '../../../../ports/outbound/workspace/workspace-root-resolver.js';
import type { WorkspaceWriteAccessResolver } from '../../../../ports/outbound/workspace/workspace-write-access-resolver.js';
import type { ContinuablePromptRequests } from '../context/context-evidence-continuation.js';
import { gatewayReferenceId } from '../../support/gateway-reference-id.js';
import {
  emptyPromptRunWorkflowContextProvider,
  type PromptRunWorkflowContextProvider,
} from './prompt-run-workflow-context.js';
import type { PromptRunShadowModeReadinessInput } from './prompt-run-shadow-mode-readiness.js';
import type { PromptRunShadowModeBindingSeedReceipt } from '../../../../ports/outbound/run/prompt-run-shadow-mode-binding-registry.js';
import type { SelectOperatingShape } from '../../../../ports/inbound/chat-runtime-use-case-ports.js';
import { PromptRunOperatingShapeReadiness } from './prompt-run-operating-shape-readiness.js';

export interface PromptRunRequestIdProvider {
  (): string;
}

export interface PromptRunOpeningTimestampProvider {
  (): number;
}

export interface PromptRunShadowModeObserver {
  observe(input: PromptRunShadowModeReadinessInput): void;
}

export interface PromptRunShadowModeOpeningSeedStager {
  stageOpeningSeed(input: {
    readonly requestRefId: string;
    readonly taskRefId?: string;
    readonly seedReceipt: PromptRunShadowModeBindingSeedReceipt;
  }): unknown;
}

export interface PromptRunOpeningReadinessContext {
  readonly workspaceRootResolver: WorkspaceRootResolver;
  readonly workspaceWriteAccessResolver: WorkspaceWriteAccessResolver;
  readonly routeInstructionRequest: RouteInstructionRequest;
  readonly operatingShapeReadiness: PromptRunOperatingShapeReadiness;
  readonly continuableRequests: ContinuablePromptRequests;
  readonly requestId: PromptRunRequestIdProvider;
  readonly now: PromptRunOpeningTimestampProvider;
  readonly workflowContextProvider: PromptRunWorkflowContextProvider;
  readonly shadowModeObserver: PromptRunShadowModeObserver;
  readonly shadowModeOpeningSeedStager: PromptRunShadowModeOpeningSeedStager;
}

export interface PromptRunOpeningReadinessContextInput {
  readonly workspaceRootResolver: WorkspaceRootResolver;
  readonly workspaceWriteAccessResolver: WorkspaceWriteAccessResolver;
  readonly routeInstructionRequest: RouteInstructionRequest;
  readonly selectOperatingShape: SelectOperatingShape;
  readonly continuableRequests: ContinuablePromptRequests;
  readonly requestId?: PromptRunRequestIdProvider;
  readonly now?: PromptRunOpeningTimestampProvider;
  readonly workflowContextProvider?: PromptRunWorkflowContextProvider;
  readonly shadowModeObserver?: PromptRunShadowModeObserver;
  readonly shadowModeOpeningSeedStager?: PromptRunShadowModeOpeningSeedStager;
}

const systemPromptRunRequestId = (): string => gatewayReferenceId('req');

export const createPromptRunOpeningReadinessContext = (
  input: PromptRunOpeningReadinessContextInput,
): PromptRunOpeningReadinessContext => ({
  workspaceRootResolver: input.workspaceRootResolver,
  workspaceWriteAccessResolver: input.workspaceWriteAccessResolver,
  routeInstructionRequest: input.routeInstructionRequest,
  operatingShapeReadiness: new PromptRunOperatingShapeReadiness(input.selectOperatingShape),
  continuableRequests: input.continuableRequests,
  requestId: input.requestId ?? systemPromptRunRequestId,
  now: input.now ?? Date.now,
  workflowContextProvider: input.workflowContextProvider ?? emptyPromptRunWorkflowContextProvider,
  shadowModeObserver: input.shadowModeObserver ?? Object.freeze({ observe: () => undefined }),
  shadowModeOpeningSeedStager:
    input.shadowModeOpeningSeedStager ?? Object.freeze({ stageOpeningSeed: () => undefined }),
});
