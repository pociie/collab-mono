export type AgentTier = 'team' | 'personal';
export type AgentInstruction = string;
export type AgentSkill = string;
export type AgentMcp = string;
export type InitScript = string;

export type AgentDefinition = {
  id: string;
  tier: AgentTier;
  name: string;
  role: string;
  scope: string[];
  instructions: AgentInstruction;
  skills: AgentSkill[];
  mcps: AgentMcp[];
  initScript: InitScript;
  baseAgentId?: string;
};

export const agentDefined = (
  id: string,
  tier: AgentTier,
  name: string,
  role: string,
  baseAgentId?: string,
): AgentDefinition => ({
  id, tier, name, role,
  scope: [],
  instructions: '',
  skills: [],
  mcps: [],
  initScript: '',
  baseAgentId,
});

export const agentScopeExtended = (agent: AgentDefinition, scopeId: string): AgentDefinition =>
  agent.scope.includes(scopeId) ? agent : { ...agent, scope: [...agent.scope, scopeId] };

export const agentScopeNarrowed = (agent: AgentDefinition, scopeId: string): AgentDefinition =>
  ({ ...agent, scope: agent.scope.filter(s => s !== scopeId) });

export const instructionOverridden = (agent: AgentDefinition, instruction: AgentInstruction): AgentDefinition =>
  ({ ...agent, instructions: instruction });

export const skillAddedToAgent = (agent: AgentDefinition, skill: AgentSkill): AgentDefinition =>
  agent.skills.includes(skill) ? agent : { ...agent, skills: [...agent.skills, skill] };

export const skillRemovedFromAgent = (agent: AgentDefinition, skillId: AgentSkill): AgentDefinition =>
  ({ ...agent, skills: agent.skills.filter(s => s !== skillId) });

export const mcpConnected = (agent: AgentDefinition, mcp: AgentMcp): AgentDefinition =>
  agent.mcps.includes(mcp) ? agent : { ...agent, mcps: [...agent.mcps, mcp] };

export const mcpDisconnected = (agent: AgentDefinition, mcpId: AgentMcp): AgentDefinition =>
  ({ ...agent, mcps: agent.mcps.filter(m => m !== mcpId) });

export const initScriptUpdated = (agent: AgentDefinition, script: InitScript): AgentDefinition =>
  ({ ...agent, initScript: script });

export const resolvedInstructions = (
  personal: AgentDefinition,
  base: AgentDefinition,
): AgentInstruction =>
  personal.instructions.trim() ? personal.instructions : base.instructions;

export const isPersonalOverride = (agent: AgentDefinition): boolean =>
  agent.tier === 'personal' && agent.baseAgentId !== undefined;

export const coversScope = (agent: AgentDefinition, scopeId: string): boolean =>
  agent.scope.includes(scopeId);
