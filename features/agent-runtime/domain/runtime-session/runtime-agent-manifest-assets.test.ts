import { describe, expect, it } from 'vitest';
import {
  RuntimeAgentManifestAssistantHookRefs,
  RuntimeAgentManifestAssets,
  RuntimeAgentManifestMcpRefs,
  RuntimeAgentManifestSkillRefs,
  type RuntimeAgentManifestMcpRef,
  type RuntimeAgentManifestSkillRef,
} from './runtime-agent-manifest-assets.js';

describe('RuntimeAgentManifestAssets', () => {
  it('projects shorthand agent assets into manifest refs', () => {
    const assets = RuntimeAgentManifestAssets.fromAgent({
      tier: 'personal',
      skills: ['typescript'],
      mcps: ['docs'],
      assistantHooks: ['review-helper'],
      initScript: 'npm test',
    });

    expect(assets.source()).toBe('compiled-artifact');
    expect(assets.skillRefs()).toEqual([{ name: 'typescript' }]);
    expect(assets.mcpRefs()).toEqual([{ name: 'docs', transport: 'stdio' }]);
    expect(assets.assistantHookRefs()).toEqual([{ name: 'review-helper' }]);
    expect(assets.initScripts()).toEqual(['compiled-artifact:initScript']);
    expect(assets.skillManifestEntries()).toEqual([{
      name: 'typescript',
      source: 'compiled-artifact',
    }]);
    expect(assets.mcpManifestEntries()).toEqual([{ name: 'docs', transport: 'stdio' }]);
    expect(assets.assistantHookManifestEntries()).toEqual([{
      name: 'review-helper',
      source: 'compiled-artifact',
    }]);
  });

  it('prefers explicit refs and keeps manifest assets immutable', () => {
    const skillRefs: RuntimeAgentManifestSkillRef[] = [{ name: 'react', descriptorPath: 'skills/react/SKILL.md' }];
    const mcpRefs: RuntimeAgentManifestMcpRef[] = [{
      name: 'figma',
      capabilitySnapshot: {
        tools: ['get_design_context'],
        resources: [],
        prompts: [],
      },
    }];
    const assets = RuntimeAgentManifestAssets.fromAgent({
      tier: 'team',
      skills: ['ignored'],
      mcps: ['ignored'],
      skillRefs,
      mcpRefs,
    });

    skillRefs[0] = { name: 'mutated' };
    mcpRefs[0] = {
      name: 'mutated',
      capabilitySnapshot: {
        tools: [],
        resources: [],
        prompts: [],
      },
    };
    const firstRead = assets.mcpRefs();
    (firstRead[0]?.capabilitySnapshot?.tools as string[] | undefined)?.push('mutated-read');

    expect(assets.source()).toBe('team-settings');
    expect(assets.skillRefs()).toEqual([{ name: 'react', descriptorPath: 'skills/react/SKILL.md' }]);
    expect(assets.mcpRefs()).toEqual([{
      name: 'figma',
      capabilitySnapshot: {
        tools: ['get_design_context'],
        resources: [],
        prompts: [],
      },
    }]);
    expect(assets.skillManifestEntries()).toEqual([{
      name: 'react',
      descriptorPath: 'skills/react/SKILL.md',
      source: 'team-settings',
    }]);
  });

  it('expresses manifest asset ref selection as reusable read materials', () => {
    const skillRefs: RuntimeAgentManifestSkillRef[] = [{ name: 'react' }];
    const mcpRefs: RuntimeAgentManifestMcpRef[] = [{
      name: 'figma',
      capabilitySnapshot: {
        tools: ['get_design_context'],
        resources: [],
        prompts: [],
      },
    }];
    const skillMaterial = RuntimeAgentManifestSkillRefs.fromAgent({
      skills: ['ignored'],
      skillRefs,
    });
    const mcpMaterial = RuntimeAgentManifestMcpRefs.fromAgent({
      mcps: ['ignored'],
      mcpRefs,
    });
    const hookMaterial = RuntimeAgentManifestAssistantHookRefs.fromAgent({
      assistantHooks: ['review-helper'],
    });
    const firstMcpRead = mcpMaterial.refs();

    skillRefs[0] = { name: 'mutated' };
    (firstMcpRead[0]?.capabilitySnapshot?.tools as string[] | undefined)?.push('mutated');

    expect(skillMaterial.refs()).toEqual([{ name: 'react' }]);
    expect(mcpMaterial.refs()).toEqual([{
      name: 'figma',
      capabilitySnapshot: {
        tools: ['get_design_context'],
        resources: [],
        prompts: [],
      },
    }]);
    expect(RuntimeAgentManifestMcpRefs.fromAgent({ mcps: ['docs'] }).refs()).toEqual([{
      name: 'docs',
      transport: 'stdio',
    }]);
    expect(hookMaterial.refs()).toEqual([{ name: 'review-helper' }]);
  });
});
