import {
  analyzeInstructionSignals,
  classifyInstructionIntent,
} from '../../domain/input/index.js';
import {
  compileAgentWorkflowRouteContract,
  createConversationRequestRef,
  deterministicRouteFallback,
  routeForLlmRouteJudgement,
  createWorkflowRoutingRequest,
  WorkflowRouting,
} from '../../domain/execution/index.js';
import type {
  RouteInstructionRequest,
  RouteInstructionRequestInput,
  RouteInstructionRequestOutput,
} from '../ports/inbound/route-instruction-request.js';

export function createRouteInstructionRequestUseCase(): RouteInstructionRequest {
  return {
    conduct(input: RouteInstructionRequestInput): RouteInstructionRequestOutput {
      const signalProfile = analyzeInstructionSignals(input.content);
      const intent = classifyInstructionIntent(input.content);
      const requestRef = createConversationRequestRef({
        id: input.requestRefId,
        content: input.content,
        requestRef: input.requestRef,
      });
      const routingRequest = createWorkflowRoutingRequest({
        requestRef,
        signalProfile,
        legacyIntent: intent,
        workspacePath: input.workspacePath,
        hasWriteAccess: input.hasWriteAccess,
        contextRefKinds: input.contextRefKinds,
        availableAgents: input.availableAgents,
        providerId: input.providerId,
        modelId: input.modelId,
        structuredJudgement: input.structuredJudgement,
      });
      const routeReadiness = WorkflowRouting.fromSnapshot(routingRequest).routeReadiness();
      const route = routingRequest.structuredJudgement
        ? routeForLlmRouteJudgement({
          judgement: routingRequest.structuredJudgement,
          hasWorkspacePath: routeReadiness.hasWorkspacePath(),
        })
        : deterministicRouteFallback({
          intent,
          signalProfile,
          hasWorkspacePath: routeReadiness.hasWorkspacePath(),
        });
      return {
        intent,
        signalProfile,
        continuationSignal: routingRequest.continuationSignal,
        route,
        routeContract: compileAgentWorkflowRouteContract({
          intent: routingRequest.legacyIntent,
          continuationSignal: routingRequest.continuationSignal,
          route,
          requestRef: routingRequest.requestRef,
          workspacePath: routingRequest.workspacePath,
          hasWriteAccess: routingRequest.hasWriteAccess,
          availableAgents: routingRequest.availableAgents,
          contextRefKinds: routingRequest.contextRefKinds,
          providerId: routingRequest.providerId,
          modelId: routingRequest.modelId,
          signalProfile,
          requestSurface: routingRequest.requestSurface,
          judgement: routingRequest.structuredJudgement,
        }),
        requestRef,
      };
    },
  };
}
