import type {
  AgentRoutingCapability,
} from '../snapshot/prompt-run-conversation-snapshots.js';
import type {
  PromptRunRoutingAgentEntry,
  PromptRunRoutingArtifactBundle,
  PromptRunRoutingTeamSettings,
} from './prompt-run-routing-context-types.js';

export function agentCapabilitiesFor(
  teamSettings: PromptRunRoutingTeamSettings,
  artifactBundle: PromptRunRoutingArtifactBundle | undefined,
): readonly AgentRoutingCapability[] {
  const entries = artifactBundle?.entries.length ? artifactBundle.entries : teamSettings.entries;
  return entries.map(entry => {
    const skills = entry.agent.skills ?? [];
    const mcps = entry.agent.mcps ?? [];
    const assistantHooks = entry.agent.assistantHooks ?? [];
    const inferredCapabilities = inferAgentCapabilities({
      id: entry.agent.id,
      name: entry.agent.name,
      scope: entry.agent.scope,
      instructions: entry.agent.instructions,
      skills,
      mcps,
      assistantHooks,
    });
    return {
      agentId: entry.agent.id,
      label: entry.agent.name ?? entry.agent.id,
      role: entry.agent.scope[0] ?? entry.agent.tier,
      capabilities: [
        'conversation.respond',
        ...inferredCapabilities,
        ...skills.map(skill => `skill.${skill}`),
        ...mcps.map(mcp => `mcp.${mcp}`),
        ...assistantHooks.map(hook => `hook.${hook}`),
        entry.policy.requiresApproval ? 'approval.required' : 'approval.optional',
      ],
      preferredTopologies: entry.policy.requiresApproval ? ['human_interrupt'] : ['direct', 'chain'],
      defaultModel: entry.policy.preferredModel,
      modelTier: entry.policy.preferredModel.toLowerCase().includes('mini') ? 'small' : 'default',
      toolPolicyHints: entry.policy.requiresApproval ? ['approval_required'] : ['guided'],
      contextRequirements: entry.agent.scope,
    };
  });
}

function inferAgentCapabilities(input: {
  readonly id: string;
  readonly name?: string;
  readonly scope: readonly string[];
  readonly instructions?: string;
  readonly skills: readonly string[];
  readonly mcps: readonly string[];
  readonly assistantHooks: readonly string[];
}): readonly string[] {
  const text = [
    input.id,
    input.name,
    input.instructions,
    ...input.scope,
    ...input.skills,
    ...input.mcps,
    ...input.assistantHooks,
  ].filter(Boolean).join(' ').toLowerCase();
  const capabilities = new Set<string>();
  if (/(front|ui|ux|react|web|code|docs|document|workspace|backend|runtime|engineer)/.test(text)) {
    capabilities.add('workspace.read');
    capabilities.add('workspace.edit.proposal');
  }
  if (/(review|qa|quality|security|audit|검토|품질|보안)/.test(text)) {
    capabilities.add('review.structured');
    capabilities.add('quality.evaluate');
  }
  if (/(agent|setting|config|preset|model|tool-policy|tool policy|설정|프리셋)/.test(text)) {
    capabilities.add('agent.configure.proposal');
  }
  if (/(workflow|orchestrator|runtime|sub-agent|subagent|handoff|approval|run)/.test(text)) {
    capabilities.add('workflow.inspect');
    capabilities.add('workflow.transition');
    capabilities.add('workflow.retry');
  }
  return [...capabilities];
}
