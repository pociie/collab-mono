import type {
  AgentRuntimePhaseArchitecturePatternHint,
  AgentRuntimePhaseInterruptionMaterial,
  AgentRuntimePhaseResumeMaterial,
  PhaseArchitecturePattern,
  PhasePatternSelectionConfidence,
} from './prompt-run-runtime-snapshots.js';

export type PromptRunPhaseProjectionStatus =
  | 'observed'
  | 'waiting_interruption';

export interface PromptRunPhasePatternSnapshot {
  readonly primaryPattern: PhaseArchitecturePattern;
  readonly nestedPatterns: readonly PhaseArchitecturePattern[];
  readonly confidence: PhasePatternSelectionConfidence;
  readonly source: AgentRuntimePhaseArchitecturePatternHint['source'];
}

export interface PromptRunPhaseInterruptionProjection {
  readonly kind: AgentRuntimePhaseInterruptionMaterial['kind'];
  readonly owner: AgentRuntimePhaseInterruptionMaterial['owner'];
  readonly status: AgentRuntimePhaseInterruptionMaterial['status'];
  readonly summary?: string;
  readonly requiredNextAction?: string;
  readonly resumeMaterial?: AgentRuntimePhaseResumeMaterial;
}

export interface PromptRunPhaseProjectionInput {
  readonly runId: string;
  readonly patternHint: AgentRuntimePhaseArchitecturePatternHint;
  readonly interruption?: PromptRunPhaseInterruptionProjection;
  readonly traceCount?: number;
}

export interface PromptRunPhaseProjectionSnapshot {
  readonly runId: string;
  readonly phaseId: string;
  readonly phaseName?: string;
  readonly pattern: PromptRunPhasePatternSnapshot;
  readonly status: PromptRunPhaseProjectionStatus;
  readonly interruption?: PromptRunPhaseInterruptionProjection;
  readonly traceCount: number;
}

export class PromptRunPhaseProjection {
  static from(input: PromptRunPhaseProjectionInput): PromptRunPhaseProjectionSnapshot {
    return {
      runId: input.runId,
      phaseId: input.patternHint.phaseId,
      phaseName: input.patternHint.phaseName,
      pattern: {
        primaryPattern: input.patternHint.primaryPattern,
        nestedPatterns: [...input.patternHint.nestedPatterns],
        confidence: input.patternHint.confidence,
        source: input.patternHint.source,
      },
      status: input.interruption ? 'waiting_interruption' : 'observed',
      interruption: input.interruption ? cloneInterruptionProjection(input.interruption) : undefined,
      traceCount: input.traceCount ?? 0,
    };
  }
}

function cloneInterruptionProjection(
  interruption: PromptRunPhaseInterruptionProjection,
): PromptRunPhaseInterruptionProjection {
  return {
    kind: interruption.kind,
    owner: interruption.owner,
    status: interruption.status,
    summary: interruption.summary,
    requiredNextAction: interruption.requiredNextAction,
    resumeMaterial: interruption.resumeMaterial ? {
      phaseId: interruption.resumeMaterial.phaseId,
      owner: interruption.resumeMaterial.owner,
      evidenceRefs: [...interruption.resumeMaterial.evidenceRefs],
      requiredNextAction: interruption.resumeMaterial.requiredNextAction,
      missingEvidenceRefs: interruption.resumeMaterial.missingEvidenceRefs
        ? [...interruption.resumeMaterial.missingEvidenceRefs]
        : undefined,
      policyRefs: interruption.resumeMaterial.policyRefs
        ? [...interruption.resumeMaterial.policyRefs]
        : undefined,
      handoffRefs: interruption.resumeMaterial.handoffRefs
        ? [...interruption.resumeMaterial.handoffRefs]
        : undefined,
      coordinationRefs: interruption.resumeMaterial.coordinationRefs
        ? [...interruption.resumeMaterial.coordinationRefs]
        : undefined,
      validationRefs: interruption.resumeMaterial.validationRefs
        ? [...interruption.resumeMaterial.validationRefs]
        : undefined,
    } : undefined,
  };
}
