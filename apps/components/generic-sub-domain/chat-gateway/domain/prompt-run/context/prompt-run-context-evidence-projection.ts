import type {
  PromptRunTraceIntent,
} from '../lifecycle/prompt-run-start.js';
import type {
  PromptRunContextEvidenceSourceKind,
  PromptRunMaterializedContextRef,
} from './prompt-run-context-evidence-materialization-types.js';

export interface PromptRunContextEvidenceRouteContext {
  readonly id: string;
  readonly requiredKinds: readonly string[];
  readonly missingKinds: readonly string[];
}

export interface PromptRunContextEvidenceDecision {
  readonly requirementKind: string;
  readonly sourceKind: PromptRunContextEvidenceSourceKind;
  readonly label: string;
  readonly status: 'loaded' | 'skipped';
  readonly reason: string;
  readonly contextRefKind?: PromptRunMaterializedContextRef['kind'];
  readonly path?: string;
  readonly sourceRef?: string;
}

export interface PromptRunContextEvidenceRef {
  readonly kind: PromptRunMaterializedContextRef['kind'];
  readonly label?: string;
  readonly name?: string;
  readonly path?: string;
}

export type PromptRunContextEvidenceTraceStep =
  | {
      readonly kind: 'emit';
      readonly trace: PromptRunTraceIntent;
    }
  | {
      readonly kind: 'skip';
      readonly reason: 'no_context_evidence_decisions' | 'no_context_compaction';
    };

export class PromptRunContextEvidenceProjection {
  static compactionTraceStep(input: {
    readonly runId: string;
    readonly runKind: PromptRunTraceIntent['runKind'];
    readonly compactedKinds: readonly string[];
  }): PromptRunContextEvidenceTraceStep {
    if (input.compactedKinds.length === 0) {
      return {
        kind: 'skip',
        reason: 'no_context_compaction',
      };
    }
    return {
      kind: 'emit',
      trace: {
        runId: input.runId,
        runKind: input.runKind,
        type: 'context_compaction',
        status: 'success',
        summary: `컨텍스트 예산 초과로 일부만 포함됨: ${input.compactedKinds.join(', ')}`,
        detail: { compactedKinds: input.compactedKinds },
      },
    };
  }

  static compactionTrace(input: {
    readonly runId: string;
    readonly runKind: PromptRunTraceIntent['runKind'];
    readonly compactedKinds: readonly string[];
  }): PromptRunTraceIntent | undefined {
    const step = PromptRunContextEvidenceProjection.compactionTraceStep(input);
    return step.kind === 'emit' ? step.trace : undefined;
  }

  static materializedTraceStep(input: {
    readonly runId: string;
    readonly runKind: PromptRunTraceIntent['runKind'];
    readonly routeContext: PromptRunContextEvidenceRouteContext;
    readonly refs: readonly PromptRunContextEvidenceRef[];
    readonly decisions: readonly PromptRunContextEvidenceDecision[];
  }): PromptRunContextEvidenceTraceStep {
    if (input.decisions.length === 0) {
      return {
        kind: 'skip',
        reason: 'no_context_evidence_decisions',
      };
    }
    const loadedCount = input.decisions.filter(decision => decision.status === 'loaded').length;
    return {
      kind: 'emit',
      trace: {
        runId: input.runId,
        runKind: input.runKind,
        type: 'context_assembly',
        status: loadedCount > 0 ? 'success' : 'running',
        summary: `context evidence materialized ${loadedCount}/${input.decisions.length} candidates`,
        detail: {
          kind: 'context_evidence_materialized',
          routeContractId: input.routeContext.id,
          requiredKinds: input.routeContext.requiredKinds,
          missingKinds: input.routeContext.missingKinds,
          loadedContextRefs: input.refs.map(ref => ({
            kind: ref.kind,
            label: labelForContextRef(ref),
            path: pathForContextRef(ref),
          })),
          decisions: input.decisions,
        },
      },
    };
  }

  static materializedTrace(input: {
    readonly runId: string;
    readonly runKind: PromptRunTraceIntent['runKind'];
    readonly routeContext: PromptRunContextEvidenceRouteContext;
    readonly refs: readonly PromptRunContextEvidenceRef[];
    readonly decisions: readonly PromptRunContextEvidenceDecision[];
  }): PromptRunTraceIntent | undefined {
    const step = PromptRunContextEvidenceProjection.materializedTraceStep(input);
    return step.kind === 'emit' ? step.trace : undefined;
  }
}

function labelForContextRef(ref: PromptRunContextEvidenceRef): string {
  if ((ref.kind === 'workspace_file' || ref.kind === 'workspace_directory') && typeof ref.name === 'string') {
    return ref.name;
  }
  if (
    (ref.kind === 'mission_doc' ||
      ref.kind === 'git_diff' ||
      ref.kind === 'chat_message' ||
      ref.kind === 'orchestrator_run' ||
      ref.kind === 'sub_agent_run') &&
    typeof ref.label === 'string'
  ) {
    return ref.label;
  }
  return 'context';
}

function pathForContextRef(ref: PromptRunContextEvidenceRef): string | undefined {
  if (ref.kind === 'workspace_file' || ref.kind === 'workspace_directory') return ref.path;
  return undefined;
}
