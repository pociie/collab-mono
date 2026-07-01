import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type {
  AgentRoutingCapability,
  ConversationInstructionRoute,
  InstructionIntentKind,
  LlmRouteJudgement,
} from '@collab/feature-conversation/read-model';

export type RouteScenarioMode = 'deterministic' | 'structured';

export type RoutePolicyTransition =
  | 'missing_workspace_to_context_request'
  | 'write_denied_disables_workspace_edit'
  | 'high_risk_requires_approval'
  | 'agent_config_requires_approval'
  | 'continuation_requires_session_context';

export interface ConversationRouteScenario {
  readonly id: string;
  readonly priority: 'P0' | 'P1' | 'P2';
  readonly mode: RouteScenarioMode;
  readonly content: string;
  readonly workspacePath?: string;
  readonly hasWriteAccess?: boolean;
  readonly providerId?: string;
  readonly modelId?: string;
  readonly contextRefKinds?: readonly string[];
  readonly availableAgents?: readonly AgentRoutingCapability[];
  readonly structuredJudgement?: LlmRouteJudgement;
  readonly policyTransition?: RoutePolicyTransition;
  readonly expected: {
    readonly intentKind?: InstructionIntentKind;
    readonly route: ConversationInstructionRoute;
    readonly topology?: string;
    readonly modelTier?: string;
    readonly providerId?: string;
    readonly modelId?: string;
    readonly workspaceEdit?: string;
    readonly webSearch?: string;
    readonly approvalRequired?: boolean;
    readonly approvalKind?: string;
    readonly requiredContextKinds?: readonly string[];
    readonly selectedAgentIds?: readonly string[];
    readonly continuationPresent?: boolean;
  };
}

export interface ConversationRouteScenarioDocument {
  readonly version: number;
  readonly coverage: {
    readonly minimumRouteKindCoverage: number;
    readonly maximumWorkspaceEditShare: number;
    readonly requiredModes: readonly RouteScenarioMode[];
    readonly requiredPolicyTransitions: readonly RoutePolicyTransition[];
  };
  readonly cases: readonly ConversationRouteScenario[];
}

export function loadConversationRouteScenarios(
  path = 'resources/conversation-route-cases.json',
): ConversationRouteScenarioDocument {
  const absolutePath = resolve(process.cwd(), path);
  return JSON.parse(readFileSync(absolutePath, 'utf8')) as ConversationRouteScenarioDocument;
}
