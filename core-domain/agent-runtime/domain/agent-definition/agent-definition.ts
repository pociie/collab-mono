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

export class AgentDefinitionPresence {
  private constructor(
    private readonly agentIdValue: string,
    private readonly definitionValue?: AgentDefinition,
  ) {}

  static from(input: {
    readonly agentId: string;
    readonly definition?: AgentDefinition;
  }): AgentDefinitionPresence {
    return new AgentDefinitionPresence(
      input.agentId,
      input.definition ? cloneAgentDefinition(input.definition) : undefined,
    );
  }

  definition(): AgentDefinition {
    if (!this.definitionValue) {
      throw new Error(`Agent not found: ${this.agentIdValue}`);
    }

    return cloneAgentDefinition(this.definitionValue);
  }
}

export class BaseAgentDefinitionRequirement {
  private constructor(
    private readonly baseAgentIdValue: string,
    private readonly definitionValue?: AgentDefinition,
  ) {}

  static from(input: {
    readonly baseAgentId: string;
    readonly definition?: AgentDefinition;
  }): BaseAgentDefinitionRequirement {
    return new BaseAgentDefinitionRequirement(
      input.baseAgentId,
      input.definition ? cloneAgentDefinition(input.definition) : undefined,
    );
  }

  definition(): AgentDefinition {
    if (!this.definitionValue) {
      throw new Error(`Base agent not found: ${this.baseAgentIdValue}`);
    }

    return cloneAgentDefinition(this.definitionValue);
  }
}

export interface DefinitionProfileSnapshot {
  readonly isPersonalOverride: boolean;
  readonly scope: readonly string[];
}

export interface DefinitionRuntimeAssetsSnapshot {
  readonly skills: readonly AgentSkill[];
  readonly mcps: readonly AgentMcp[];
  readonly initScript: InitScript;
  readonly skillCount: number;
  readonly mcpCount: number;
  readonly hasInitScript: boolean;
}

export interface DefinitionScopeCoverageSnapshot {
  readonly scopeId: string;
  readonly covered: boolean;
  readonly availableScope: readonly string[];
}

export class DefinitionScopeCoverage {
  private constructor(
    private readonly scopeIdValue: string,
    private readonly coveredValue: boolean,
    private readonly availableScopeValue: readonly string[],
  ) {}

  static from(input: {
    readonly scopeId: string;
    readonly availableScope: readonly string[];
  }): DefinitionScopeCoverage {
    const scopeAssignments = DefinitionAssignmentList.from(input.availableScope);
    return new DefinitionScopeCoverage(
      input.scopeId,
      scopeAssignments.includes(input.scopeId),
      scopeAssignments.values(),
    );
  }

  scopeId(): string {
    return this.scopeIdValue;
  }

  coversRequestedScope(): boolean {
    return this.coveredValue;
  }

  availableScope(): readonly string[] {
    return [...this.availableScopeValue];
  }

  snapshot(): DefinitionScopeCoverageSnapshot {
    return {
      scopeId: this.scopeId(),
      covered: this.coversRequestedScope(),
      availableScope: this.availableScope(),
    };
  }
}

export class DefinitionProfile {
  private constructor(
    private readonly personalOverrideValue: boolean,
    private readonly scopeValue: readonly string[],
  ) {}

  static from(agent: AgentDefinition): DefinitionProfile {
    return new DefinitionProfile(
      agent.tier === 'personal' && agent.baseAgentId !== undefined,
      [...agent.scope],
    );
  }

  isPersonalOverride(): boolean {
    return this.personalOverrideValue;
  }

  scopeCoverage(scopeId: string): DefinitionScopeCoverage {
    return DefinitionScopeCoverage.from({
      scopeId,
      availableScope: this.scopeValue,
    });
  }

  coversScope(scopeId: string): boolean {
    return this.scopeCoverage(scopeId).coversRequestedScope();
  }

  snapshot(): DefinitionProfileSnapshot {
    return {
      isPersonalOverride: this.isPersonalOverride(),
      scope: [...this.scopeValue],
    };
  }
}

export class DefinitionRuntimeAssets {
  private constructor(
    private readonly skillValues: readonly AgentSkill[],
    private readonly mcpValues: readonly AgentMcp[],
    private readonly initScriptValue: InitScript,
  ) {}

  static from(agent: AgentDefinition): DefinitionRuntimeAssets {
    return new DefinitionRuntimeAssets(
      [...agent.skills],
      [...agent.mcps],
      agent.initScript,
    );
  }

  skills(): readonly AgentSkill[] {
    return [...this.skillValues];
  }

  mcps(): readonly AgentMcp[] {
    return [...this.mcpValues];
  }

  initScript(): InitScript {
    return this.initScriptValue;
  }

  skillCount(): number {
    return this.skillValues.length;
  }

  mcpCount(): number {
    return this.mcpValues.length;
  }

  hasInitScript(): boolean {
    return this.initScriptValue.trim().length > 0;
  }

  snapshot(): DefinitionRuntimeAssetsSnapshot {
    return {
      skills: this.skills(),
      mcps: this.mcps(),
      initScript: this.initScript(),
      skillCount: this.skillCount(),
      mcpCount: this.mcpCount(),
      hasInitScript: this.hasInitScript(),
    };
  }
}

export interface InstructionResolutionSnapshot {
  readonly effectiveInstructions: AgentInstruction;
  readonly inheritedFromBase: boolean;
  readonly changesPersonalDefinition: boolean;
}

export class InstructionResolution {
  private constructor(
    private readonly effectiveInstructionsValue: AgentInstruction,
    private readonly inheritedFromBaseValue: boolean,
    private readonly changesPersonalDefinitionValue: boolean,
  ) {}

  static between(personal: AgentDefinition, base: AgentDefinition): InstructionResolution {
    const personalInstructions = personal.instructions.trim();
    const inheritedFromBase = !personalInstructions;
    const effectiveInstructions = inheritedFromBase ? base.instructions : personal.instructions;
    return new InstructionResolution(
      effectiveInstructions,
      inheritedFromBase,
      effectiveInstructions !== personal.instructions,
    );
  }

  effectiveInstructions(): AgentInstruction {
    return this.effectiveInstructionsValue;
  }

  inheritedFromBase(): boolean {
    return this.inheritedFromBaseValue;
  }

  changesPersonalDefinition(): boolean {
    return this.changesPersonalDefinitionValue;
  }

  snapshot(): InstructionResolutionSnapshot {
    return {
      effectiveInstructions: this.effectiveInstructions(),
      inheritedFromBase: this.inheritedFromBase(),
      changesPersonalDefinition: this.changesPersonalDefinition(),
    };
  }
}

export class DefinitionInstructionInheritancePlan {
  private constructor(private readonly updatedPersonalDefinitionValues: readonly AgentDefinition[]) {}

  static forBaseDefinition(input: {
    readonly base: AgentDefinition;
    readonly personalDefinitions: readonly AgentDefinition[];
  }): DefinitionInstructionInheritancePlan {
    return new DefinitionInstructionInheritancePlan(
      this.updatedPersonalDefinitionsFor(input.personalDefinitions, input.base),
    );
  }

  updatedPersonalDefinitions(): readonly AgentDefinition[] {
    return this.updatedPersonalDefinitionValues.map(cloneAgentDefinition);
  }

  updatedPersonalDefinitionIds(): readonly string[] {
    return this.updatedPersonalDefinitionValues.map((agent) => agent.id);
  }

  private static updatedPersonalDefinitionsFor(
    personalDefinitions: readonly AgentDefinition[],
    base: AgentDefinition,
  ): readonly AgentDefinition[] {
    return personalDefinitions
      .flatMap((personal) => DefinitionInstructionInheritanceReview
        .forPersonalDefinition({ personal, base })
        .updatedPersonalDefinitions());
  }
}

class DefinitionInstructionInheritanceReview {
  private constructor(
    private readonly personalValue: AgentDefinition,
    private readonly resolutionValue: InstructionResolution,
  ) {}

  static forPersonalDefinition(input: {
    readonly personal: AgentDefinition;
    readonly base: AgentDefinition;
  }): DefinitionInstructionInheritanceReview {
    return new DefinitionInstructionInheritanceReview(
      cloneAgentDefinition(input.personal),
      AgentDefinitionModel.from(input.personal).instructionResolutionWithBase(input.base),
    );
  }

  changesPersonalDefinition(): boolean {
    return this.resolutionValue.changesPersonalDefinition();
  }

  updatedPersonalDefinitions(): readonly AgentDefinition[] {
    if (!this.changesPersonalDefinition()) {
      return [];
    }

    return [
      instructionOverridden(
        this.personalValue,
        this.resolutionValue.effectiveInstructions(),
      ),
    ];
  }
}

export class AgentDefinitionModel {
  private constructor(private readonly agent: AgentDefinition) {}

  static from(agent: AgentDefinition): AgentDefinitionModel {
    return new AgentDefinitionModel(cloneAgentDefinition(agent));
  }

  profile(): DefinitionProfile {
    return DefinitionProfile.from(this.agent);
  }

  scopeCoverage(scopeId: string): DefinitionScopeCoverage {
    return this.profile().scopeCoverage(scopeId);
  }

  runtimeAssets(): DefinitionRuntimeAssets {
    return DefinitionRuntimeAssets.from(this.agent);
  }

  instructionResolutionWithBase(base: AgentDefinition): InstructionResolution {
    return InstructionResolution.between(this.agent, base);
  }
}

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
  ({ ...agent, scope: DefinitionAssignmentList.from(agent.scope).with(scopeId) });

export const agentScopeNarrowed = (agent: AgentDefinition, scopeId: string): AgentDefinition =>
  ({ ...agent, scope: DefinitionAssignmentList.from(agent.scope).without(scopeId) });

export const instructionOverridden = (agent: AgentDefinition, instruction: AgentInstruction): AgentDefinition =>
  ({ ...agent, instructions: instruction });

export const skillAddedToAgent = (agent: AgentDefinition, skill: AgentSkill): AgentDefinition =>
  ({ ...agent, skills: DefinitionAssignmentList.from(agent.skills).with(skill) });

export const skillRemovedFromAgent = (agent: AgentDefinition, skillId: AgentSkill): AgentDefinition =>
  ({ ...agent, skills: DefinitionAssignmentList.from(agent.skills).without(skillId) });

export const mcpConnected = (agent: AgentDefinition, mcp: AgentMcp): AgentDefinition =>
  ({ ...agent, mcps: DefinitionAssignmentList.from(agent.mcps).with(mcp) });

export const mcpDisconnected = (agent: AgentDefinition, mcpId: AgentMcp): AgentDefinition =>
  ({ ...agent, mcps: DefinitionAssignmentList.from(agent.mcps).without(mcpId) });

export const initScriptUpdated = (agent: AgentDefinition, script: InitScript): AgentDefinition =>
  ({ ...agent, initScript: script });

export const resolvedInstructions = (
  personal: AgentDefinition,
  base: AgentDefinition,
): AgentInstruction =>
  AgentDefinitionModel.from(personal)
    .instructionResolutionWithBase(base)
    .effectiveInstructions();

export const isPersonalOverride = (agent: AgentDefinition): boolean =>
  AgentDefinitionModel.from(agent).profile().isPersonalOverride();

export const coversScope = (agent: AgentDefinition, scopeId: string): boolean =>
  AgentDefinitionModel.from(agent).scopeCoverage(scopeId).coversRequestedScope();

const cloneAgentDefinition = (agent: AgentDefinition): AgentDefinition => ({
  ...agent,
  scope: [...agent.scope],
  skills: [...agent.skills],
  mcps: [...agent.mcps],
});

class DefinitionAssignmentList<T extends string> {
  private constructor(private readonly valuesValue: readonly T[]) {}

  static from<T extends string>(values: readonly T[]): DefinitionAssignmentList<T> {
    return new DefinitionAssignmentList([...values]);
  }

  includes(value: T): boolean {
    return this.valuesValue.includes(value);
  }

  with(value: T): T[] {
    if (this.includes(value)) {
      return this.values();
    }

    return [...this.valuesValue, value];
  }

  without(value: T): T[] {
    return this.valuesValue.filter(item => item !== value);
  }

  values(): T[] {
    return [...this.valuesValue];
  }
}
