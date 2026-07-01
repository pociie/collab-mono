import type { ConversationInstructionRoute } from '@collab/feature-conversation/read-model';
import type {
  ConversationRouteScenario,
  ConversationRouteScenarioDocument,
} from './conversation-route-scenarios.js';

export const conversationRouteKinds: readonly ConversationInstructionRoute[] = [
  'status_query',
  'workspace_edit_plan',
  'model_response',
  'context_request',
  'approval_flow',
  'agent_configuration',
  'workflow_management',
  'failure_recovery',
];

export interface RouteCoverageReport {
  readonly coveredRoutes: readonly ConversationInstructionRoute[];
  readonly routeCoverage: number;
  readonly workspaceEditShare: number;
  readonly modes: readonly string[];
  readonly policyTransitions: readonly string[];
}

export function routeCoverageReport(cases: readonly ConversationRouteScenario[]): RouteCoverageReport {
  const coveredRoutes = unique(cases.map(scenario => scenario.expected.route));
  const workspaceEditCount = cases.filter(scenario => scenario.expected.route === 'workspace_edit_plan').length;
  return {
    coveredRoutes,
    routeCoverage: coveredRoutes.length / conversationRouteKinds.length,
    workspaceEditShare: workspaceEditCount / Math.max(cases.length, 1),
    modes: unique(cases.map(scenario => scenario.mode)),
    policyTransitions: unique(cases.map(scenario => scenario.policyTransition).filter(isPresent)),
  };
}

export function assertRouteCoverage(document: ConversationRouteScenarioDocument): RouteCoverageReport {
  const report = routeCoverageReport(document.cases);
  const missingRoutes = conversationRouteKinds.filter(route => !report.coveredRoutes.includes(route));
  if (report.routeCoverage < document.coverage.minimumRouteKindCoverage) {
    throw new Error(
      `Route scenario coverage ${(report.routeCoverage * 100).toFixed(1)}% is below required ${(document.coverage.minimumRouteKindCoverage * 100).toFixed(1)}%. Missing: ${missingRoutes.join(', ')}`,
    );
  }
  if (report.workspaceEditShare > document.coverage.maximumWorkspaceEditShare) {
    throw new Error(
      `Workspace edit scenario share ${(report.workspaceEditShare * 100).toFixed(1)}% exceeds ${(document.coverage.maximumWorkspaceEditShare * 100).toFixed(1)}%.`,
    );
  }
  for (const mode of document.coverage.requiredModes) {
    if (!report.modes.includes(mode)) throw new Error(`Route scenario coverage is missing ${mode} mode.`);
  }
  for (const transition of document.coverage.requiredPolicyTransitions) {
    if (!report.policyTransitions.includes(transition)) {
      throw new Error(`Route scenario coverage is missing policy transition ${transition}.`);
    }
  }
  return report;
}

function unique<T>(items: readonly T[]): T[] {
  return [...new Set(items)];
}

function isPresent<T>(value: T | undefined): value is T {
  return value !== undefined;
}
