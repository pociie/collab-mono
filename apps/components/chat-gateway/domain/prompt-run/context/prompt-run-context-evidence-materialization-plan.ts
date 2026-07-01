import type {
  PromptRunContextEvidenceAttachment,
  PromptRunContextEvidenceMaterializationDecision,
  PromptRunContextEvidenceMaterializationSnapshot,
  PromptRunContextEvidenceSource,
  PromptRunMaterializedContextRef,
  PromptRunRoutingKnowledgeContext,
} from './prompt-run-context-evidence-materialization-types.js';
import {
  PromptRunContextEvidenceSourceProjection,
} from './prompt-run-context-evidence-source-projection.js';

function unique(values: readonly string[]): string[] {
  return [...new Set(values.map(value => value.trim()).filter(Boolean))];
}

function contextRefKey(ref: PromptRunMaterializedContextRef): string {
  if (ref.kind === 'workspace_file' || ref.kind === 'workspace_directory') return `${ref.kind}:${ref.path}`;
  if (ref.kind === 'mission_doc') return `${ref.kind}:${ref.id}`;
  if (ref.kind === 'chat_message') return `${ref.kind}:${ref.id}`;
  if (ref.kind === 'git_diff') return `${ref.kind}:${ref.id}`;
  if (ref.kind === 'orchestrator_run' || ref.kind === 'sub_agent_run') return `${ref.kind}:${ref.runId}`;
  return JSON.stringify(ref);
}

export class PromptRunContextEvidenceMaterialization {
  static materialize(input: {
    readonly requirementKinds: readonly string[];
    readonly sourcesByRequirement?: Record<string, readonly PromptRunContextEvidenceSource[]>;
    readonly existingRefs?: readonly PromptRunMaterializedContextRef[];
    readonly attachments?: readonly PromptRunContextEvidenceAttachment[];
    readonly routingKnowledge?: PromptRunRoutingKnowledgeContext;
  }): PromptRunContextEvidenceMaterializationSnapshot {
    const refs: PromptRunMaterializedContextRef[] = [];
    const decisions: PromptRunContextEvidenceMaterializationDecision[] = [];
    const knownRefs = new Set((input.existingRefs ?? []).map(contextRefKey));

    for (const requirementKind of unique(input.requirementKinds)) {
      const sources = input.sourcesByRequirement?.[requirementKind] ?? [];
      if (sources.length === 0) {
        decisions.push({
          requirementKind,
          sourceKind: 'workspace_setting',
          label: requirementKind,
          status: 'skipped',
          reason: 'No context evidence source is configured for this requirement.',
        });
        continue;
      }

      for (const source of sources) {
        const projection = PromptRunContextEvidenceSourceProjection.from({
          requirementKind,
          source,
          attachments: input.attachments,
          routingKnowledge: input.routingKnowledge,
        });
        const materializationStep = projection.materializationStep();
        if (materializationStep.kind === 'blocked') {
          decisions.push(projection.decision({
            status: 'skipped',
            reason: materializationStep.reason,
          }));
          continue;
        }

        if (materializationStep.kind === 'unavailable') {
          decisions.push(projection.decision({
            status: 'skipped',
            reason: 'The source could not be converted to an existing chat context reference.',
          }));
          continue;
        }

        const materialized = materializationStep.ref;
        const key = contextRefKey(materialized);
        if (knownRefs.has(key)) {
          decisions.push(projection.decision({
            status: 'skipped',
            reason: 'An equivalent context reference is already attached.',
            ref: materialized,
          }));
          continue;
        }

        knownRefs.add(key);
        refs.push(materialized);
        decisions.push(projection.decision({
          status: 'loaded',
          reason: materializationStep.reason,
          ref: materialized,
        }));
      }
    }

    return { refs, decisions };
  }
}
