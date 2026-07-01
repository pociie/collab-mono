import type {
  PromptRunContextEvidenceDecision,
  PromptRunContextEvidenceRef,
  PromptRunContextEvidenceRouteContext,
} from './prompt-run-context-evidence-projection.js';
import type {
  PromptRunContextEvidenceAttachment,
  PromptRunContextEvidenceMaterializationSnapshot,
  PromptRunContextEvidenceSource,
  PromptRunMaterializedContextRef,
  PromptRunRoutingKnowledgeContext,
} from './prompt-run-context-evidence-materialization.js';
import {
  PromptRunContextEvidenceMaterialization,
} from './prompt-run-context-evidence-materialization.js';

export interface PromptRunContextAssemblyRoute {
  readonly missingRequirementKinds: readonly string[];
  readonly contextEvidence: PromptRunContextEvidenceRouteContext;
}

export interface PromptRunContextAssemblyTraceInput {
  readonly routeContext: PromptRunContextEvidenceRouteContext;
  readonly refs: readonly PromptRunContextEvidenceRef[];
  readonly decisions: readonly PromptRunContextEvidenceDecision[];
}

export class PromptRunContextAssemblySettlement<
  TContextRef extends PromptRunMaterializedContextRef = PromptRunMaterializedContextRef,
> {
  private constructor(
    private readonly input: {
      readonly route: PromptRunContextAssemblyRoute;
      readonly sourcesByRequirement?: Record<string, readonly PromptRunContextEvidenceSource[]>;
      readonly existingRefs?: readonly TContextRef[];
      readonly attachments?: readonly PromptRunContextEvidenceAttachment[];
      readonly routingKnowledge?: PromptRunRoutingKnowledgeContext;
    },
  ) {}

  static fromRoute<TContextRef extends PromptRunMaterializedContextRef>(input: {
    readonly route: PromptRunContextAssemblyRoute;
    readonly sourcesByRequirement?: Record<string, readonly PromptRunContextEvidenceSource[]>;
    readonly existingRefs?: readonly TContextRef[];
    readonly attachments?: readonly PromptRunContextEvidenceAttachment[];
    readonly routingKnowledge?: PromptRunRoutingKnowledgeContext;
  }): PromptRunContextAssemblySettlement<TContextRef> {
    return new PromptRunContextAssemblySettlement(input);
  }

  materialization(): PromptRunContextEvidenceMaterializationSnapshot {
    return PromptRunContextEvidenceMaterialization.materialize({
      requirementKinds: this.input.route.missingRequirementKinds,
      sourcesByRequirement: this.input.sourcesByRequirement,
      existingRefs: this.input.existingRefs,
      attachments: this.input.attachments,
      routingKnowledge: this.input.routingKnowledge,
    });
  }

  requestedContextRefs(): readonly (TContextRef | PromptRunMaterializedContextRef)[] {
    return [
      ...(this.input.existingRefs ?? []),
      ...this.materialization().refs,
    ];
  }

  contextEvidenceTraceInput(): PromptRunContextAssemblyTraceInput {
    const materialization = this.materialization();
    return {
      routeContext: this.input.route.contextEvidence,
      refs: materialization.refs,
      decisions: materialization.decisions,
    };
  }
}
