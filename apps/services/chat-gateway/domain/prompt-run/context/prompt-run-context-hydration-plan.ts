import {
  PromptRunContextRefHydration,
} from './prompt-run-context-ref-hydration.js';
import {
  PromptRunContextReferences,
} from './prompt-run-context-references.js';
import type {
  PromptRunHydratedWorkspaceContextRef,
  PromptRunWorkspaceContextRef,
} from './prompt-run-context-hydration-types.js';
import type {
  PromptRunMaterializedContextRef,
} from './prompt-run-context-evidence-materialization.js';

export type {
  PromptRunGitDiffSummarySnapshot,
  PromptRunHydratedWorkspaceContextRef,
  PromptRunOrchestratorRecallSnapshot,
  PromptRunRecallRequest,
  PromptRunRecallSnapshot,
  PromptRunSubAgentRecallSnapshot,
  PromptRunWorkspaceContextRef,
  PromptRunWorkspaceDirectoryContextFiles,
  PromptRunWorkspaceDirectoryContextSnapshot,
} from './prompt-run-context-hydration-types.js';
export {
  ContextRefHydrationState,
  PromptRunContextRefHydration,
} from './prompt-run-context-ref-hydration.js';
export type {
  ContextRefGitDiffHydrationStep,
  ContextRefMissionDocumentHydrationStep,
  ContextRefRunRecallStep,
  ContextRefWorkspaceHydrationStep,
  ContextRefWorkspaceMatchStep,
} from './prompt-run-context-ref-hydration.js';
export {
  PromptRunWorkspaceContextHydration,
  WorkspaceContextHydrationState,
} from './prompt-run-workspace-context-hydration.js';
export type {
  WorkspaceContextHydrationStep,
} from './prompt-run-workspace-context-hydration.js';

export type PromptRunWorkspaceHydrationPlanStep =
  | {
      readonly kind: 'hydrate';
      readonly refs: readonly PromptRunWorkspaceContextRef[];
    }
  | {
      readonly kind: 'skip';
    };

export class PromptRunContextHydrationPlan {
  private constructor(private readonly refs: readonly PromptRunMaterializedContextRef[]) {}

  static fromRefs(refs: readonly PromptRunMaterializedContextRef[]): PromptRunContextHydrationPlan {
    return new PromptRunContextHydrationPlan(refs);
  }

  hasRefs(): boolean {
    return PromptRunContextReferences.from(this.refs).hasItems();
  }

  workspaceRefsNeedingHydration(): readonly PromptRunWorkspaceContextRef[] {
    return this.refs.flatMap(ref => {
      const hydrationStep = PromptRunContextRefHydration.from(ref).state().workspaceHydrationStep();
      return hydrationStep.kind === 'hydrate' ? [hydrationStep.ref] : [];
    });
  }

  workspaceRefsForHydration(input: {
    readonly workspaceContextLoaderAvailable: boolean;
  }): readonly PromptRunWorkspaceContextRef[] {
    if (!input.workspaceContextLoaderAvailable) return [];
    return this.workspaceRefsNeedingHydration();
  }

  workspaceHydrationStep(input: {
    readonly workspaceContextLoaderAvailable: boolean;
  }): PromptRunWorkspaceHydrationPlanStep {
    const refs = this.workspaceRefsForHydration(input);
    return refs.length > 0
      ? { kind: 'hydrate', refs }
      : { kind: 'skip' };
  }

  mergeWorkspaceHydration(
    hydratedRefs: readonly PromptRunHydratedWorkspaceContextRef[],
  ): readonly PromptRunMaterializedContextRef[] {
    const hydratedByPath = new Map<string, PromptRunHydratedWorkspaceContextRef>(
      hydratedRefs.map(ref => [ref.path, ref]),
    );

    return this.refs.map(ref => {
      const matchStep = PromptRunContextRefHydration.from(ref).state().workspaceMatchStep();
      if (matchStep.kind === 'skip') return ref;
      return hydratedByPath.get(matchStep.path) ?? ref;
    });
  }
}
