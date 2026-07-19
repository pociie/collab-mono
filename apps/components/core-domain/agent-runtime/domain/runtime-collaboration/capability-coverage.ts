import type {
  AgentCapabilityCoverageReport,
  AgentCapabilityScore,
  DynamicWorkflowRoleNeed,
} from '../confidence/index.js';
import type {
  DynamicWorkflowMaterializationAgentCandidate,
} from '../workflow-declaration/index.js';
import type {
  CollaborationCapabilityCoverage,
} from './collaboration-planning.js';

export type CollaborationAgentCapabilityCandidate = DynamicWorkflowMaterializationAgentCandidate;

export interface CollaborationCapabilityMatcher extends CollaborationCapabilityCoverage {}

const SCOPE_CAPABILITY_ALIASES: Readonly<Record<string, readonly string[]>> = {
  code: ['workspace.edit.proposal', 'implementation.plan'],
  front: ['workspace.edit.proposal', 'ui.review', 'design.review'],
  frontend: ['workspace.edit.proposal', 'ui.review', 'design.review'],
  ui: ['ui.review', 'design.review'],
  design: ['design.review', 'ui.review'],
  doc: ['document.draft', 'review.structured'],
  review: ['review.structured', 'quality.evaluate', 'risk.review'],
  risk: ['risk.review', 'quality.evaluate'],
  security: ['risk.review', 'quality.evaluate'],
  test: ['test.plan', 'quality.evaluate'],
  qa: ['test.plan', 'quality.evaluate'],
  data: ['storage.schema', 'risk.review'],
  devops: ['deployment.review', 'risk.review'],
  context: ['context.retrieve'],
  planner: ['implementation.plan'],
};

export class DefaultCollaborationCapabilityMatcher implements CollaborationCapabilityMatcher {
  match(input: {
    readonly need: DynamicWorkflowRoleNeed;
    readonly agents: readonly CollaborationAgentCapabilityCandidate[];
    readonly usedAgentIds?: ReadonlySet<string>;
  }): AgentCapabilityCoverageReport {
    const used = input.usedAgentIds ?? new Set<string>();
    const scores = this.agentScoresFor(input.need, this.availableAgents(input.agents, used));
    const best = this.bestScore(scores);
    const requiredCapabilities = requiredCapabilitiesFor(input.need);
    const coveredCapabilities = best?.matchedCapabilities ?? [];
    return {
      requiredCapabilities,
      coveredCapabilities,
      missingCapabilities: this.missingCapabilities(requiredCapabilities, coveredCapabilities),
      candidateScores: scores,
      coverageRatio: best?.score ?? 0,
    };
  }

  private availableAgents(
    agents: readonly CollaborationAgentCapabilityCandidate[],
    usedAgentIds: ReadonlySet<string>,
  ): readonly CollaborationAgentCapabilityCandidate[] {
    return agents.filter(agent => !usedAgentIds.has(agent.id));
  }

  private agentScoresFor(
    need: DynamicWorkflowRoleNeed,
    agents: readonly CollaborationAgentCapabilityCandidate[],
  ): readonly AgentCapabilityScore[] {
    return agents
      .map(agent => scoreAgent(need, agent))
      .sort((a, b) => b.score - a.score);
  }

  private bestScore(scores: readonly AgentCapabilityScore[]): AgentCapabilityScore | undefined {
    return scores[0];
  }

  private missingCapabilities(
    requiredCapabilities: readonly string[],
    coveredCapabilities: readonly string[],
  ): readonly string[] {
    return requiredCapabilities.filter(capability => !coveredCapabilities.includes(capability));
  }
}

export function createCollaborationCapabilityMatcher(): CollaborationCapabilityMatcher {
  return new DefaultCollaborationCapabilityMatcher();
}

function scoreAgent(
  need: DynamicWorkflowRoleNeed,
  agent: CollaborationAgentCapabilityCandidate,
): AgentCapabilityScore {
  const capabilities = candidateCapabilities(agent);
  const requiredCapabilities = requiredCapabilitiesFor(need);
  const matchedCapabilities = requiredCapabilities.filter(capability => capabilities.has(capability));
  const matchedOutputKinds = capabilities.has(canonical(need.expectedOutput)) ? [need.expectedOutput] : [];
  const matchedContextKinds = need.requiredContextKinds.filter(kind => capabilities.has(canonical(kind)));
  const capabilityRatio = requiredCapabilities.length > 0
    ? matchedCapabilities.length / requiredCapabilities.length
    : 1;
  const outputBonus = matchedOutputKinds.length > 0 ? 0.15 : 0;
  const contextBonus = need.requiredContextKinds.length > 0
    ? Math.min(0.15, matchedContextKinds.length / need.requiredContextKinds.length * 0.15)
    : 0;
  const score = Math.min(1, Math.round((capabilityRatio * 0.8 + outputBonus + contextBonus) * 100) / 100);
  return {
    agentId: agent.id,
    score,
    matchedCapabilities,
    matchedOutputKinds,
    matchedContextKinds,
    reasons: [
      ...(matchedCapabilities.length ? [`capabilities=${matchedCapabilities.join(',')}`] : []),
      ...(matchedOutputKinds.length ? [`output=${matchedOutputKinds.join(',')}`] : []),
      ...(matchedContextKinds.length ? [`context=${matchedContextKinds.join(',')}`] : []),
    ],
  };
}

function requiredCapabilitiesFor(need: DynamicWorkflowRoleNeed): readonly string[] {
  return need.requiredCapabilities.map(canonical);
}

function candidateCapabilities(agent: CollaborationAgentCapabilityCandidate): Set<string> {
  const values = [
    ...(agent.scope ?? []),
    ...(agent.skills ?? []),
    ...(agent.mcps ?? []),
    ...(agent.assistantHooks ?? []),
    ...(agent.preferredRoutes ?? []),
    ...(agent.outputKinds ?? []),
    agent.riskProfile,
  ].filter((value): value is string => Boolean(value));
  const capabilities = new Set<string>();
  for (const value of values) {
    const token = canonical(value);
    if (!token) continue;
    capabilities.add(token);
    for (const alias of SCOPE_CAPABILITY_ALIASES[token] ?? []) capabilities.add(alias);
  }
  return capabilities;
}

function canonical(value: string): string {
  return value.toLowerCase().replace(/[_\s:/]+/g, '.').replace(/[^a-z0-9.-]+/g, '');
}
