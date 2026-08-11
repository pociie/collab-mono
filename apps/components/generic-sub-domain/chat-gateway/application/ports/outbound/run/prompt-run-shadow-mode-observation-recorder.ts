import type {
  PromptRunShadowMismatchCategory,
  PromptRunShadowMode,
  PromptRunShadowSelectionSource,
  PromptRunShadowCapabilityId,
  PromptRunShadowWorkstream,
} from '../../../../domain/prompt-run/index.js';

export const PROMPT_RUN_SHADOW_MODE_OBSERVATION_RECORDER = Symbol(
  'PROMPT_RUN_SHADOW_MODE_OBSERVATION_RECORDER',
);
export const PROMPT_RUN_SHADOW_LEGACY_AUTO_ROUTE_OBSERVER = Symbol(
  'PROMPT_RUN_SHADOW_LEGACY_AUTO_ROUTE_OBSERVER',
);

export type PromptRunShadowPurpose =
  | 'communication'
  | 'task'
  | 'loop'
  | 'workflow_control'
  | 'unavailable';

export type PromptRunShadowConfidenceBand = 'low' | 'medium' | 'high' | 'unavailable';

export type PromptRunShadowWorkspaceStatus = 'not_requested' | 'unavailable' | 'present_untrusted';

export type PromptRunShadowComparisonAxis =
  | 'route'
  | 'topology'
  | 'tier'
  | 'workstream_role'
  | 'workspace'
  | 'rejected_selection';

export interface PromptRunShadowComparisonAxisObservation {
  readonly axis: PromptRunShadowComparisonAxis;
  readonly status: 'aligned' | 'mismatch' | 'unknown';
  readonly mismatches: readonly PromptRunShadowMismatchCategory[];
}

export interface PromptRunShadowModeObservation {
  readonly schemaVersion: 1;
  readonly policyVersion: string;
  readonly requestRefId: string;
  readonly purpose: PromptRunShadowPurpose;
  readonly confidenceBand: PromptRunShadowConfidenceBand;
  readonly selectedMode: PromptRunShadowMode;
  readonly selectionSource: PromptRunShadowSelectionSource;
  readonly workstreams: readonly PromptRunShadowWorkstream[];
  readonly capabilityIds: readonly PromptRunShadowCapabilityId[];
  readonly trustedEvidenceCount: number;
  readonly workspaceStatus: PromptRunShadowWorkspaceStatus;
  readonly authorityLookupExpected: boolean;
  readonly enforcementPosture: 'enforced' | 'development_open';
  readonly comparisonAxes: readonly PromptRunShadowComparisonAxisObservation[];
  readonly mismatches: readonly PromptRunShadowMismatchCategory[];
  readonly zeroGrant: true | 'unavailable';
  readonly hardSafety: 'preserved' | 'unavailable';
  readonly finalEdgeEnforcement: 'required' | 'unavailable';
  readonly rollbackOwner: 'chat-gateway-compatibility';
  readonly rollbackDisposition: 'disable-shadow-observer';
}

export interface PromptRunShadowModeObservationRecorder {
  record(
    input: PromptRunShadowModeObservation,
    context?: { readonly workspacePath?: string },
  ): void;
}

export interface PromptRunShadowLegacyAutoRouteObserver {
  observe(input: { readonly requestRefId: string; readonly autoRouteSelected: boolean }): void;
}
