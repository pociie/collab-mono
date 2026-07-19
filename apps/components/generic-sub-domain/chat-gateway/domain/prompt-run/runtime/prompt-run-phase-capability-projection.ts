import type {
  AgentRuntimePhaseCapabilityBindingSnapshot,
  AgentRuntimePhaseCapabilityFitDecision,
  PhaseArchitecturePattern,
} from './prompt-run-runtime-snapshots.js';

export interface PromptRunPhaseCapabilityProjectionSnapshot {
  readonly runId: string;
  readonly phaseId: string;
  readonly phaseName?: string;
  readonly primaryPattern: PhaseArchitecturePattern;
  readonly decision: AgentRuntimePhaseCapabilityFitDecision;
  readonly roleRequirementCount: number;
  readonly requiredCapabilityCount: number;
  readonly optionalCapabilityCount: number;
  readonly forbiddenCapabilityCount: number;
  readonly skillBindingCount: number;
  readonly toolGrantCount: number;
  readonly hookBindingCount: number;
  readonly findingCount: number;
  readonly source: AgentRuntimePhaseCapabilityBindingSnapshot['source'];
}

export class PromptRunPhaseCapabilityProjection {
  static from(input: {
    readonly runId: string;
    readonly capabilityBinding: AgentRuntimePhaseCapabilityBindingSnapshot;
  }): PromptRunPhaseCapabilityProjectionSnapshot {
    const { capabilityBinding } = input;
    return {
      runId: input.runId,
      phaseId: capabilityBinding.phaseId,
      phaseName: capabilityBinding.phaseName,
      primaryPattern: capabilityBinding.primaryPattern,
      decision: capabilityBinding.decision,
      roleRequirementCount: capabilityBinding.roleRequirements.length,
      requiredCapabilityCount: countRoleItems(
        capabilityBinding,
        requirement => requirement.requiredCapabilities.length,
      ),
      optionalCapabilityCount: countRoleItems(
        capabilityBinding,
        requirement => requirement.optionalCapabilities?.length ?? 0,
      ),
      forbiddenCapabilityCount: countRoleItems(
        capabilityBinding,
        requirement => requirement.forbiddenCapabilities?.length ?? 0,
      ),
      skillBindingCount: countRoleItems(
        capabilityBinding,
        requirement => requirement.skillBindings?.length ?? 0,
      ),
      toolGrantCount: countRoleItems(
        capabilityBinding,
        requirement => requirement.toolGrants?.length ?? 0,
      ),
      hookBindingCount: countRoleItems(
        capabilityBinding,
        requirement => requirement.hookBindings?.length ?? 0,
      ),
      findingCount: capabilityBinding.findingCount,
      source: capabilityBinding.source,
    };
  }
}

function countRoleItems(
  capabilityBinding: AgentRuntimePhaseCapabilityBindingSnapshot,
  count: (requirement: AgentRuntimePhaseCapabilityBindingSnapshot['roleRequirements'][number]) => number,
): number {
  return capabilityBinding.roleRequirements.reduce(
    (total, requirement) => total + count(requirement),
    0,
  );
}
