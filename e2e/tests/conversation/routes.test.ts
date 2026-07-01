import { describe, expect, it } from 'vitest';
import { instructionRoutingUseCases } from '@collab/feature-conversation/composition';
import {
  assertRouteCoverage,
  routeCoverageReport,
} from '../../lib/route-coverage.js';
import {
  loadConversationRouteScenarios,
  type ConversationRouteScenario,
} from '../../lib/conversation-route-scenarios.js';

const scenarioDocument = loadConversationRouteScenarios();
const routeInstruction = instructionRoutingUseCases().routeInstructionRequest;

describe('[P0] conversation route contract E2E coverage', () => {
  it('covers at least 80% of route kinds without overfitting to workspace edit', () => {
    const report = assertRouteCoverage(scenarioDocument);

    expect(report.routeCoverage).toBeGreaterThanOrEqual(0.8);
    expect(report.workspaceEditShare).toBeLessThanOrEqual(0.5);
    expect(report.coveredRoutes).toEqual(expect.arrayContaining([
      'status_query',
      'model_response',
      'workspace_edit_plan',
      'context_request',
      'approval_flow',
      'agent_configuration',
      'workflow_management',
      'failure_recovery',
    ]));
  });
});

describe('[P0] conversation route contract E2E scenarios', () => {
  for (const scenario of scenarioDocument.cases) {
    it(`[${scenario.priority}] routes ${scenario.id}`, () => {
      const routed = routeInstruction.conduct({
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

      expect(routed.requestRef).toEqual(expect.objectContaining({
        id: `e2e-${scenario.id}`,
        label: '요청',
      }));
      if (scenario.expected.intentKind) {
        expect(routed.intent.kind).toBe(scenario.expected.intentKind);
      }
      expect(routed.route).toBe(scenario.expected.route);
      expect(routed.routeContract.routeKind).toBe(scenario.expected.route);

      assertExpectedContract(scenario, routed.routeContract, routed.continuationSignal.present);
    });
  }
});

describe('[P1] conversation route scenario report', () => {
  it('keeps the scenario mix visible for future route additions', () => {
    expect(routeCoverageReport(scenarioDocument.cases)).toMatchObject({
      coveredRoutes: expect.any(Array),
      routeCoverage: expect.any(Number),
      workspaceEditShare: expect.any(Number),
      modes: expect.arrayContaining(['deterministic', 'structured']),
    });
  });
});

function assertExpectedContract(
  scenario: ConversationRouteScenario,
  contract: ReturnType<typeof routeInstruction.conduct>['routeContract'],
  continuationPresent: boolean,
) {
  const expected = scenario.expected;
  if (expected.topology) expect(contract.topology).toBe(expected.topology);
  if (expected.modelTier) expect(contract.modelSelection.tier).toBe(expected.modelTier);
  if (expected.providerId) expect(contract.modelSelection.providerId).toBe(expected.providerId);
  if (expected.modelId) expect(contract.modelSelection.modelId).toBe(expected.modelId);
  if (expected.workspaceEdit) expect(contract.toolPolicy.workspaceEdit).toBe(expected.workspaceEdit);
  if (expected.webSearch) expect(contract.toolPolicy.webSearch).toBe(expected.webSearch);
  if (expected.approvalRequired !== undefined) {
    expect(contract.approvalPolicy.required).toBe(expected.approvalRequired);
  }
  if (expected.approvalKind) expect(contract.approvalPolicy.approvalKind).toBe(expected.approvalKind);
  if (expected.requiredContextKinds) {
    expect(contract.contextPlan.requiredKinds).toEqual(expect.arrayContaining([...expected.requiredContextKinds]));
  }
  if (expected.selectedAgentIds) {
    expect(contract.selectedAgents.map(agent => agent.agentId)).toEqual(expect.arrayContaining([...expected.selectedAgentIds]));
  }
  if (expected.continuationPresent !== undefined) {
    expect(continuationPresent).toBe(expected.continuationPresent);
  }

  if (scenario.mode === 'structured') {
    expect(contract.trace.confidence).toBe(scenario.structuredJudgement?.confidence);
    expect(contract.trace.reasoning).toBe(scenario.structuredJudgement?.reasoning);
  }
}
