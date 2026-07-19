import { describe, expect, it } from 'vitest';
import {
  AgentDefinitionPresence,
  AgentDefinitionModel,
  BaseAgentDefinitionRequirement,
  DefinitionInstructionInheritancePlan,
  agentDefined,
  agentScopeExtended,
  agentScopeNarrowed,
  coversScope,
  isPersonalOverride,
  mcpConnected,
  mcpDisconnected,
  resolvedInstructions,
  skillAddedToAgent,
  skillRemovedFromAgent,
} from '../domain/agent-definition/index.js';

describe('AgentDefinitionModel', () => {
  it('requires an agent definition as domain material before runtime collaboration', () => {
    const agent = {
      ...agentDefined('team-runtime', 'team', 'Team Runtime', 'runtime'),
      scope: ['runtime'],
    };
    const presence = AgentDefinitionPresence.from({
      agentId: agent.id,
      definition: agent,
    });
    const definition = presence.definition();

    definition.scope.push('mutated');

    expect(presence.definition().scope).toEqual(['runtime']);
    expect(() => AgentDefinitionPresence.from({
      agentId: 'missing-agent',
    }).definition()).toThrow('Agent not found: missing-agent');
  });

  it('requires a base definition as domain material before inheritance sync', () => {
    const base = {
      ...agentDefined('team-front', 'team', 'Team Front', 'frontend'),
      scope: ['frontend'],
    };
    const requirement = BaseAgentDefinitionRequirement.from({
      baseAgentId: base.id,
      definition: base,
    });
    const definition = requirement.definition();

    definition.scope.push('mutated');

    expect(requirement.definition().scope).toEqual(['frontend']);
    expect(() => BaseAgentDefinitionRequirement.from({
      baseAgentId: 'missing',
    }).definition()).toThrow('Base agent not found: missing');
  });

  it('describes definition profile decisions as a reusable value object', () => {
    const agent = {
      ...agentDefined('personal-front', 'personal', 'Personal Front', 'frontend', 'team-front'),
      scope: ['frontend', 'review'],
    };
    const profile = AgentDefinitionModel.from(agent).profile();

    expect(profile.isPersonalOverride()).toBe(true);
    expect(profile.coversScope('frontend')).toBe(true);
    expect(profile.coversScope('backend')).toBe(false);
    expect(profile.scopeCoverage('frontend').snapshot()).toEqual({
      scopeId: 'frontend',
      covered: true,
      availableScope: ['frontend', 'review'],
    });
    expect(AgentDefinitionModel.from(agent).scopeCoverage('backend').snapshot()).toEqual({
      scopeId: 'backend',
      covered: false,
      availableScope: ['frontend', 'review'],
    });
    expect(profile.snapshot()).toEqual({
      isPersonalOverride: true,
      scope: ['frontend', 'review'],
    });
    expect(isPersonalOverride(agent)).toBe(true);
    expect(coversScope(agent, 'review')).toBe(true);
  });

  it('keeps scope coverage snapshots isolated from profile scope state', () => {
    const agent = {
      ...agentDefined('team-review', 'team', 'Team Review', 'review'),
      scope: ['review'],
    };
    const coverage = AgentDefinitionModel.from(agent).scopeCoverage('review');
    const snapshot = coverage.snapshot();

    (snapshot.availableScope as string[]).push('mutated');

    expect(coverage.availableScope()).toEqual(['review']);
    expect(coverage.snapshot()).toEqual({
      scopeId: 'review',
      covered: true,
      availableScope: ['review'],
    });
  });

  it('owns source definition arrays after the model is created', () => {
    const agent = {
      ...agentDefined('team-review', 'team', 'Team Review', 'review'),
      scope: ['review'],
      skills: ['review-skill'],
      mcps: ['review-mcp'],
    };
    const model = AgentDefinitionModel.from(agent);

    agent.scope.push('mutated-scope');
    agent.skills.push('mutated-skill');
    agent.mcps.push('mutated-mcp');

    expect(model.profile().snapshot()).toEqual({
      isPersonalOverride: false,
      scope: ['review'],
    });
    expect(model.scopeCoverage('mutated-scope').coversRequestedScope()).toBe(false);
  });

  it('describes runtime assets as a reusable value object', () => {
    const agent = {
      ...agentDefined('team-runtime', 'team', 'Team Runtime', 'implementation'),
      skills: ['typescript', 'review'],
      mcps: ['collab-agent-mcp'],
      initScript: 'pnpm install',
    };
    const model = AgentDefinitionModel.from(agent);

    agent.skills.push('source-mutated-skill');
    agent.mcps.push('source-mutated-mcp');
    agent.initScript = 'mutated init';

    const assets = model.runtimeAssets();
    const snapshot = assets.snapshot() as DefinitionRuntimeAssetsMutableSnapshot;
    const skills = assets.skills() as string[];
    const mcps = assets.mcps() as string[];

    expect(assets.skills()).toEqual(['typescript', 'review']);
    expect(assets.mcps()).toEqual(['collab-agent-mcp']);
    expect(assets.initScript()).toBe('pnpm install');
    expect(assets.skillCount()).toBe(2);
    expect(assets.mcpCount()).toBe(1);
    expect(assets.hasInitScript()).toBe(true);
    expect(snapshot).toEqual({
      skills: ['typescript', 'review'],
      mcps: ['collab-agent-mcp'],
      initScript: 'pnpm install',
      skillCount: 2,
      mcpCount: 1,
      hasInitScript: true,
    });

    snapshot.skills.push('snapshot-mutated-skill');
    snapshot.mcps.push('snapshot-mutated-mcp');
    skills.push('returned-mutated-skill');
    mcps.push('returned-mutated-mcp');

    expect(assets.skills()).toEqual(['typescript', 'review']);
    expect(assets.mcps()).toEqual(['collab-agent-mcp']);
    expect(model.runtimeAssets().snapshot()).toEqual({
      skills: ['typescript', 'review'],
      mcps: ['collab-agent-mcp'],
      initScript: 'pnpm install',
      skillCount: 2,
      mcpCount: 1,
      hasInitScript: true,
    });
  });

  it('describes inherited instruction resolution without exposing use-case string comparison', () => {
    const base = {
      ...agentDefined('team-front', 'team', 'Team Front', 'frontend'),
      instructions: 'Use team instructions.',
    };
    const personal = agentDefined('personal-front', 'personal', 'Personal Front', 'frontend', 'team-front');
    const resolution = AgentDefinitionModel.from(personal).instructionResolutionWithBase(base);

    expect(resolution.effectiveInstructions()).toBe('Use team instructions.');
    expect(resolution.inheritedFromBase()).toBe(true);
    expect(resolution.changesPersonalDefinition()).toBe(true);
    expect(resolution.snapshot()).toEqual({
      effectiveInstructions: 'Use team instructions.',
      inheritedFromBase: true,
      changesPersonalDefinition: true,
    });
    expect(resolvedInstructions(personal, base)).toBe('Use team instructions.');
  });

  it('keeps personal instructions when an override is present', () => {
    const base = {
      ...agentDefined('team-front', 'team', 'Team Front', 'frontend'),
      instructions: 'Use team instructions.',
    };
    const personal = {
      ...agentDefined('personal-front', 'personal', 'Personal Front', 'frontend', 'team-front'),
      instructions: 'Use personal instructions.',
    };
    const resolution = AgentDefinitionModel.from(personal).instructionResolutionWithBase(base);

    expect(resolution.effectiveInstructions()).toBe('Use personal instructions.');
    expect(resolution.inheritedFromBase()).toBe(false);
    expect(resolution.changesPersonalDefinition()).toBe(false);
  });

  it('describes personal instruction inheritance updates as domain material', () => {
    const base = {
      ...agentDefined('team-front', 'team', 'Team Front', 'frontend'),
      instructions: 'Use latest team instructions.',
    };
    const inheritedPersonal = agentDefined(
      'personal-inherited',
      'personal',
      'Personal Inherited',
      'frontend',
      'team-front',
    );
    const overriddenPersonal = {
      ...agentDefined('personal-override', 'personal', 'Personal Override', 'frontend', 'team-front'),
      instructions: 'Keep personal instructions.',
    };

    const inheritancePlan = DefinitionInstructionInheritancePlan.forBaseDefinition({
      base,
      personalDefinitions: [inheritedPersonal, overriddenPersonal],
    });

    expect(inheritancePlan.updatedPersonalDefinitionIds()).toEqual(['personal-inherited']);
    expect(inheritancePlan.updatedPersonalDefinitions()).toEqual([
      {
        ...inheritedPersonal,
        instructions: 'Use latest team instructions.',
      },
    ]);
  });

  it('keeps inherited instruction update definitions isolated from callers', () => {
    const base = {
      ...agentDefined('team-front', 'team', 'Team Front', 'frontend'),
      instructions: 'Use latest team instructions.',
    };
    const personal = {
      ...agentDefined('personal-front', 'personal', 'Personal Front', 'frontend', 'team-front'),
      scope: ['frontend'],
      skills: ['typescript'],
      mcps: ['collab-agent-mcp'],
    };
    const inheritancePlan = DefinitionInstructionInheritancePlan.forBaseDefinition({
      base,
      personalDefinitions: [personal],
    });
    const [updated] = inheritancePlan.updatedPersonalDefinitions() as AgentDefinitionMutableArray;

    updated.scope.push('mutated-scope');
    updated.skills.push('mutated-skill');
    updated.mcps.push('mutated-mcp');

    expect(inheritancePlan.updatedPersonalDefinitions()).toEqual([
      {
        ...personal,
        instructions: 'Use latest team instructions.',
      },
    ]);
  });

  it('keeps definition assignment changes idempotent through domain material', () => {
    const agent = {
      ...agentDefined('team-front', 'team', 'Team Front', 'frontend'),
      scope: ['frontend'],
      skills: ['typescript'],
      mcps: ['collab-agent-mcp'],
    };

    const extended = agentScopeExtended(agentScopeExtended(agent, 'review'), 'review');
    const narrowed = agentScopeNarrowed(extended, 'frontend');
    const skilled = skillAddedToAgent(skillAddedToAgent(agent, 'review'), 'review');
    const unskilled = skillRemovedFromAgent(skilled, 'typescript');
    const connected = mcpConnected(mcpConnected(agent, 'filesystem'), 'filesystem');
    const disconnected = mcpDisconnected(connected, 'collab-agent-mcp');

    expect(extended.scope).toEqual(['frontend', 'review']);
    expect(narrowed.scope).toEqual(['review']);
    expect(skilled.skills).toEqual(['typescript', 'review']);
    expect(unskilled.skills).toEqual(['review']);
    expect(connected.mcps).toEqual(['collab-agent-mcp', 'filesystem']);
    expect(disconnected.mcps).toEqual(['filesystem']);
    expect(agent).toMatchObject({
      scope: ['frontend'],
      skills: ['typescript'],
      mcps: ['collab-agent-mcp'],
    });
  });
});

type DefinitionRuntimeAssetsMutableSnapshot = ReturnType<ReturnType<AgentDefinitionModel['runtimeAssets']>['snapshot']> & {
  skills: string[];
  mcps: string[];
};

type AgentDefinitionMutableArray = Array<ReturnType<typeof agentDefined> & {
  scope: string[];
  skills: string[];
  mcps: string[];
}>;
