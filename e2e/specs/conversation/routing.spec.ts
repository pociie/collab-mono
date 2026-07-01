import { describe, expect, it } from 'vitest';
import { instructionRoutingUseCases } from '@collab/feature-conversation/composition';
import { loadConversationRouteScenarios } from '../../lib/conversation-route-scenarios.js';
import type { ConversationRouteScenario } from '../../lib/conversation-route-scenarios.js';

const scenarios = loadConversationRouteScenarios();
const useCase = instructionRoutingUseCases().routeInstructionRequest;
const knownRouteKinds = new Set([
  'status_query',
  'model_response',
  'workspace_edit_plan',
  'context_request',
  'approval_flow',
  'agent_configuration',
  'workflow_management',
  'failure_recovery',
  'collaboration_planning',
  'web_research',
]);

describe('conversation route contract scenarios', () => {
  it('[P0] keeps the scenario resource broad enough to catch static routing drift', () => {
    const routeKinds = new Set(scenarios.cases.map(scenario => scenario.expected.route));
    const structuredModes = new Set(scenarios.cases.map(scenario => scenario.mode));
    const policyTransitions = new Set(scenarios.cases
      .map(scenario => scenario.policyTransition)
      .filter((value): value is NonNullable<typeof value> => Boolean(value)));
    const workspaceEditShare = scenarios.cases
      .filter(scenario => scenario.expected.route === 'workspace_edit_plan').length / scenarios.cases.length;

    expect(routeKinds.size / knownRouteKinds.size).toBeGreaterThanOrEqual(
      scenarios.coverage.minimumRouteKindCoverage,
    );
    expect(workspaceEditShare).toBeLessThanOrEqual(scenarios.coverage.maximumWorkspaceEditShare);
    expect([...structuredModes].sort()).toEqual([...scenarios.coverage.requiredModes].sort());
    for (const transition of scenarios.coverage.requiredPolicyTransitions) {
      expect(policyTransitions.has(transition)).toBe(true);
    }
  });

  it.each(scenarios.cases.map(scenario => [scenario.id, scenario] as const))(
    '[%s] routes according to the E2E scenario contract',
    (_id, scenario) => {
      const routed = routeScenario(scenario);

      if (scenario.expected.intentKind) {
        expect(routed.intent.kind).toBe(scenario.expected.intentKind);
      }
      expect(routed.route).toBe(scenario.expected.route);
      expect(routed.routeContract.routeKind).toBe(scenario.expected.route);
      if (scenario.expected.topology) {
        expect(routed.routeContract.topology).toBe(scenario.expected.topology);
      }
      if (scenario.expected.modelTier) {
        expect(routed.routeContract.modelSelection.tier).toBe(scenario.expected.modelTier);
      }
      if (scenario.expected.providerId) {
        expect(routed.routeContract.modelSelection.providerId).toBe(scenario.expected.providerId);
      }
      if (scenario.expected.modelId) {
        expect(routed.routeContract.modelSelection.modelId).toBe(scenario.expected.modelId);
      }
      if (scenario.expected.workspaceEdit) {
        expect(routed.routeContract.toolPolicy.workspaceEdit).toBe(scenario.expected.workspaceEdit);
      }
      if (scenario.expected.webSearch) {
        expect(routed.routeContract.toolPolicy.webSearch).toBe(scenario.expected.webSearch);
      }
      if (typeof scenario.expected.approvalRequired === 'boolean') {
        expect(routed.routeContract.approvalPolicy.required).toBe(scenario.expected.approvalRequired);
      }
      if (scenario.expected.approvalKind) {
        expect(routed.routeContract.approvalPolicy.approvalKind).toBe(scenario.expected.approvalKind);
      }
      for (const contextKind of scenario.expected.requiredContextKinds ?? []) {
        expect(routed.routeContract.contextPlan.requiredKinds).toContain(contextKind);
      }
      for (const agentId of scenario.expected.selectedAgentIds ?? []) {
        expect(routed.routeContract.selectedAgents.map(agent => agent.agentId)).toContain(agentId);
      }
      if (scenario.expected.continuationPresent) {
        expect(routed.continuationSignal.present).toBe(true);
      }
    },
  );
});

function routeScenario(scenario: ConversationRouteScenario) {
  return useCase.conduct({
    content: scenario.content,
    requestRefId: `e2e-${scenario.id}`,
    workspacePath: scenario.workspacePath,
    hasWriteAccess: scenario.hasWriteAccess,
    providerId: scenario.providerId,
    modelId: scenario.modelId,
    contextRefKinds: scenario.contextRefKinds,
    availableAgents: scenario.availableAgents,
    structuredJudgement: scenario.structuredJudgement,
  });
}
