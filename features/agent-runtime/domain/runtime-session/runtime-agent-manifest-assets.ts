export type RuntimeAgentManifestSource =
  | 'compiled-artifact'
  | 'team-settings';

export interface RuntimeAgentManifestMcpCapabilitySnapshot {
  readonly tools: readonly string[];
  readonly resources: readonly string[];
  readonly prompts: readonly string[];
  readonly requiresConsent?: boolean;
  readonly descriptorHash?: string;
  readonly approvedDescriptorHash?: string;
  readonly source?: string;
  readonly approvedSource?: string;
  readonly version?: string;
  readonly approvedVersion?: string;
}

export interface RuntimeAgentManifestSkillRef {
  readonly name: string;
  readonly packageRef?: string;
  readonly descriptorPath?: string;
  readonly path?: string;
  readonly description?: string;
  readonly loadMode?: string;
}

export interface RuntimeAgentManifestMcpRef {
  readonly name: string;
  readonly transport?: string;
  readonly command?: string;
  readonly description?: string;
  readonly capabilitySnapshot?: RuntimeAgentManifestMcpCapabilitySnapshot;
}

export interface RuntimeAgentManifestAssistantHookRef {
  readonly name: string;
  readonly path?: string;
  readonly description?: string;
  readonly trigger?: string;
  readonly loadMode?: string;
}

export interface RuntimeAgentManifestSkillEntry extends RuntimeAgentManifestSkillRef {
  readonly source: RuntimeAgentManifestSource;
}

export type RuntimeAgentManifestMcpEntry = RuntimeAgentManifestMcpRef;

export interface RuntimeAgentManifestAssistantHookEntry extends RuntimeAgentManifestAssistantHookRef {
  readonly source: RuntimeAgentManifestSource;
}

export interface RuntimeAgentManifestAssetsInput {
  readonly tier?: 'team' | 'personal';
  readonly skills?: readonly string[];
  readonly mcps?: readonly string[];
  readonly assistantHooks?: readonly string[];
  readonly skillRefs?: readonly RuntimeAgentManifestSkillRef[];
  readonly mcpRefs?: readonly RuntimeAgentManifestMcpRef[];
  readonly assistantHookRefs?: readonly RuntimeAgentManifestAssistantHookRef[];
  readonly initScript?: string;
}

export class RuntimeAgentManifestSkillRefs {
  private constructor(private readonly values: readonly RuntimeAgentManifestSkillRef[]) {}

  static fromAgent(
    agent: RuntimeAgentManifestAssetsInput | undefined,
  ): RuntimeAgentManifestSkillRefs {
    if (!agent) return new RuntimeAgentManifestSkillRefs([]);
    if (agent.skillRefs?.length) {
      return new RuntimeAgentManifestSkillRefs(agent.skillRefs.map(cloneSkillRef));
    }

    return new RuntimeAgentManifestSkillRefs((agent.skills ?? []).map(name => ({ name })));
  }

  refs(): readonly RuntimeAgentManifestSkillRef[] {
    return this.values.map(cloneSkillRef);
  }
}

export class RuntimeAgentManifestMcpRefs {
  private constructor(private readonly values: readonly RuntimeAgentManifestMcpRef[]) {}

  static fromAgent(
    agent: RuntimeAgentManifestAssetsInput | undefined,
  ): RuntimeAgentManifestMcpRefs {
    if (!agent) return new RuntimeAgentManifestMcpRefs([]);
    if (agent.mcpRefs?.length) {
      return new RuntimeAgentManifestMcpRefs(agent.mcpRefs.map(cloneMcpRef));
    }

    return new RuntimeAgentManifestMcpRefs((agent.mcps ?? []).map(name => ({ name, transport: 'stdio' })));
  }

  refs(): readonly RuntimeAgentManifestMcpRef[] {
    return this.values.map(cloneMcpRef);
  }
}

export class RuntimeAgentManifestAssistantHookRefs {
  private constructor(private readonly values: readonly RuntimeAgentManifestAssistantHookRef[]) {}

  static fromAgent(
    agent: RuntimeAgentManifestAssetsInput | undefined,
  ): RuntimeAgentManifestAssistantHookRefs {
    if (!agent) return new RuntimeAgentManifestAssistantHookRefs([]);
    if (agent.assistantHookRefs?.length) {
      return new RuntimeAgentManifestAssistantHookRefs(agent.assistantHookRefs.map(cloneAssistantHookRef));
    }

    return new RuntimeAgentManifestAssistantHookRefs((agent.assistantHooks ?? []).map(name => ({ name })));
  }

  refs(): readonly RuntimeAgentManifestAssistantHookRef[] {
    return this.values.map(cloneAssistantHookRef);
  }
}

export class RuntimeAgentManifestAssets {
  private constructor(
    private readonly sourceValue: RuntimeAgentManifestSource,
    private readonly skillRefsValue: readonly RuntimeAgentManifestSkillRef[],
    private readonly mcpRefsValue: readonly RuntimeAgentManifestMcpRef[],
    private readonly assistantHookRefsValue: readonly RuntimeAgentManifestAssistantHookRef[],
    private readonly initScriptValue?: string,
  ) {}

  static fromAgent(
    agent?: RuntimeAgentManifestAssetsInput,
  ): RuntimeAgentManifestAssets {
    return new RuntimeAgentManifestAssets(
      agent?.tier === 'personal' ? 'compiled-artifact' : 'team-settings',
      RuntimeAgentManifestSkillRefs.fromAgent(agent).refs(),
      RuntimeAgentManifestMcpRefs.fromAgent(agent).refs(),
      RuntimeAgentManifestAssistantHookRefs.fromAgent(agent).refs(),
      agent?.initScript,
    );
  }

  source(): RuntimeAgentManifestSource {
    return this.sourceValue;
  }

  skillRefs(): readonly RuntimeAgentManifestSkillRef[] {
    return this.skillRefsValue.map(cloneSkillRef);
  }

  skillManifestEntries(): readonly RuntimeAgentManifestSkillEntry[] {
    return this.skillRefsValue.map(skill => ({
      ...cloneSkillRef(skill),
      source: this.sourceValue,
    }));
  }

  mcpRefs(): readonly RuntimeAgentManifestMcpRef[] {
    return this.mcpRefsValue.map(cloneMcpRef);
  }

  mcpManifestEntries(): readonly RuntimeAgentManifestMcpEntry[] {
    return this.mcpRefs();
  }

  assistantHookRefs(): readonly RuntimeAgentManifestAssistantHookRef[] {
    return this.assistantHookRefsValue.map(cloneAssistantHookRef);
  }

  assistantHookManifestEntries(): readonly RuntimeAgentManifestAssistantHookEntry[] {
    return this.assistantHookRefsValue.map(hook => ({
      ...cloneAssistantHookRef(hook),
      source: this.sourceValue,
    }));
  }

  initScripts(): readonly string[] {
    return this.initScriptValue
      ? [`${this.sourceValue}:initScript`]
      : [];
  }
}

function cloneSkillRef(ref: RuntimeAgentManifestSkillRef): RuntimeAgentManifestSkillRef {
  return { ...ref };
}

function cloneMcpRef(ref: RuntimeAgentManifestMcpRef): RuntimeAgentManifestMcpRef {
  return {
    ...ref,
    capabilitySnapshot: ref.capabilitySnapshot
      ? {
          ...ref.capabilitySnapshot,
          tools: [...ref.capabilitySnapshot.tools],
          resources: [...ref.capabilitySnapshot.resources],
          prompts: [...ref.capabilitySnapshot.prompts],
        }
      : undefined,
  };
}

function cloneAssistantHookRef(
  ref: RuntimeAgentManifestAssistantHookRef,
): RuntimeAgentManifestAssistantHookRef {
  return { ...ref };
}
