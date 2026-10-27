import {
  analyzeInstructionSignals,
  applyConversationInstructionRoutingHints,
  classifyInstructionIntent,
  requestsBoundedReplyContent,
} from '../../domain/input/index.js';
import {
  compileAgentWorkflowRouteDecision,
  bindConversationExecutionScope,
  createConversationRequestRef,
  deterministicRouteFallback,
  routeForLlmRouteJudgement,
  createWorkflowRoutingRequest,
  WorkflowRouting,
} from '../../domain/execution/index.js';
import {
  evaluateConversationRouteGovernance,
  type ConversationRouteGovernanceEvaluation,
  type ConversationRouteGovernancePosture,
} from '../../domain/execution/conversation-route-governance-posture.domain-policy.js';
import type {
  RouteInstructionRequest,
  RouteInstructionRequestInput,
  RouteInstructionRequestOutput,
} from '../ports/inbound/route-instruction-request.js';

export interface GovernedRouteInstructionRequest {
  conduct(input: RouteInstructionRequestInput): {
    readonly route: RouteInstructionRequestOutput;
    readonly routeGovernance: ConversationRouteGovernanceEvaluation;
  };
}

export function createRouteInstructionRequestUseCase(): RouteInstructionRequest {
  return {
    conduct(input: RouteInstructionRequestInput): RouteInstructionRequestOutput {
      return routeInstructionRequestResult(input).route;
    },
  };
}

export function createGovernedRouteInstructionRequestUseCase(
  posture?: ConversationRouteGovernancePosture,
): GovernedRouteInstructionRequest {
  return {
    conduct(input: RouteInstructionRequestInput) {
      const result = routeInstructionRequestResult(input);
      return {
        route: result.route,
        routeGovernance: evaluateConversationRouteGovernance({
          posture,
          intent: result.route.intent,
          originalRoute: result.route.route,
          routeContract: result.route.routeContract,
          governedDecision: result.governedDecision,
          hasWorkspacePath: result.hasWorkspacePath,
          hasWriteAccess: result.hasWriteAccess,
        }),
      };
    },
  };
}

function routeInstructionRequestResult(input: RouteInstructionRequestInput) {
  const signalProfile = analyzeInstructionSignals(input.content);
  const boundedReplyContent = requestsBoundedReplyContent(input);
  const intent = applyConversationInstructionRoutingHints({
    intent: classifyInstructionIntent(input.content),
    hints: input,
  });
  const requestRef = createConversationRequestRef({
    id: input.requestRefId,
    content: input.content,
    requestRef: input.requestRef,
  });
  const executionScope = bindConversationExecutionScope(
    input.executionScopeRefs ?? {
      frameworkRef: 'framework:collab',
      teamRef: 'team:default',
      personalTemplateRef: 'personal-template:default',
      runtimeAssignmentRef: `runtime-assignment:${requestRef.id}`,
    },
  );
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
  const route = boundedReplyContent
    ? 'model_response'
    : routingRequest.structuredJudgement
      ? routeForLlmRouteJudgement({
          judgement: routingRequest.structuredJudgement,
          hasWorkspacePath: routeReadiness.hasWorkspacePath(),
        })
      : deterministicRouteFallback({
          intent,
          signalProfile,
          hasWorkspacePath: routeReadiness.hasWorkspacePath(),
        });
  const compilation = compileAgentWorkflowRouteDecision({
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
    judgement: boundedReplyContent ? undefined : routingRequest.structuredJudgement,
  });
  const hasWorkspacePath = routeReadiness.hasWorkspacePath();
  return {
    route: {
      intent,
      signalProfile,
      continuationSignal: routingRequest.continuationSignal,
      route,
      routeContract: compilation.routeContract,
      requestRef,
      executionScope,
    } satisfies RouteInstructionRequestOutput,
    governedDecision: compilation.governedDecision,
    hasWorkspacePath,
    hasWriteAccess: routingRequest.hasWriteAccess ?? hasWorkspacePath,
  };
}
