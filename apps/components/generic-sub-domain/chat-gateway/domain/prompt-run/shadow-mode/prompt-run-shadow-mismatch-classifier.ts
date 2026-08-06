export type PromptRunShadowMismatchCategory =
  | 'aligned'
  | 'legacy_status_planning_expansion'
  | 'legacy_workspace_edit_front_back_expansion'
  | 'legacy_design_without_explicit_capability'
  | 'legacy_specialist_claim_without_canonical_workstream'
  | 'legacy_auto_route_without_mode_authority'
  | 'legacy_topology_differs_from_shadow_workflow'
  | 'legacy_model_tier_differs_from_shadow_profile'
  | 'legacy_workspace_resolution_when_not_requested'
  | 'shadow_selection_rejected'
  | 'shadow_profile_derivation_unavailable';

export interface PromptRunShadowProfileComparison {
  readonly workflow: string;
  readonly modelTier: string;
  readonly workstreams: readonly string[];
  readonly workspaceStatus: string;
}

export class PromptRunShadowMismatchClassifier {
  classify(input: {
    readonly selectionRejected: boolean;
    readonly shadow: PromptRunShadowProfileComparison;
    readonly legacy: {
      readonly routeKind: string;
      readonly topology: string;
      readonly modelTier?: string;
      readonly selectedAgentRoles: readonly string[];
      readonly workspaceLookupPerformed: boolean;
    };
  }): readonly PromptRunShadowMismatchCategory[] {
    const categories = new Set<PromptRunShadowMismatchCategory>();
    const workstreams = input.shadow.workstreams;

    if (input.legacy.routeKind === 'status_query') {
      categories.add('legacy_status_planning_expansion');
    }
    if (input.legacy.routeKind === 'workspace_edit_plan') {
      categories.add('legacy_workspace_edit_front_back_expansion');
    }
    if (input.shadow.workflow !== input.legacy.topology) {
      categories.add('legacy_topology_differs_from_shadow_workflow');
    }
    if (input.legacy.modelTier !== undefined && input.shadow.modelTier !== input.legacy.modelTier) {
      categories.add('legacy_model_tier_differs_from_shadow_profile');
    }
    if (
      input.legacy.selectedAgentRoles.some(role => role.toLowerCase() === 'design') &&
      !workstreams.includes('design')
    ) {
      categories.add('legacy_design_without_explicit_capability');
    }
    if (input.legacy.selectedAgentRoles.length > 0 && workstreams.length === 0) {
      categories.add('legacy_specialist_claim_without_canonical_workstream');
    }
    if (input.legacy.workspaceLookupPerformed && input.shadow.workspaceStatus === 'not_requested') {
      categories.add('legacy_workspace_resolution_when_not_requested');
    }
    if (input.selectionRejected) {
      categories.add('shadow_selection_rejected');
    }

    return Object.freeze(categories.size === 0 ? ['aligned'] : [...categories]);
  }

  legacyAutoRoute(autoRouteSelected: boolean): PromptRunShadowMismatchCategory | undefined {
    return autoRouteSelected ? 'legacy_auto_route_without_mode_authority' : undefined;
  }
}
