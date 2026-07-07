import type {
  ContextAssemblyPlan,
  CreateContextAssemblyPlanInput,
  ContextLoadPlanItem,
  HandoffContextPackage,
  HandoffContextPackagePlan,
} from '../../chat-runtime-assembly.js';
import type { ChatRuntimeRoute } from '../../chat-runtime-policy.js';
import type {
  ContinuationStateReuseReview,
  HandoffContextRef,
} from '../../../domain/handoff/index.js';

export interface BuildHandoffContextPackagePlanInput {
  readonly assemblyInput: CreateContextAssemblyPlanInput;
  readonly contextLoads: readonly ContextLoadPlanItem[];
  readonly outputContract: {
    readonly kind: 'text' | 'structured' | 'workspace_edit_plan';
    readonly schemaName?: string;
  };
  readonly selectedCapabilities: HandoffContextPackagePlan['selectedCapabilities'];
}

export interface BuildHandoffContextPackagePlanOutput {
  readonly plan?: HandoffContextPackagePlan;
  readonly continuationReview?: ContinuationStateReuseReview;
  readonly filteredRefs: {
    readonly reused: readonly HandoffContextRef[];
    readonly stale: readonly HandoffContextRef[];
    readonly rejected: readonly HandoffContextRef[];
  };
  readonly sufficiency: {
    readonly status: 'ready' | 'blocked' | 'needs_context' | 'needs_approval';
    readonly blockers: readonly string[];
  };
  readonly budgetSummary: {
    readonly initialContextRefCount: number;
    readonly reusableContextRefCount: number;
    readonly staleContextRefCount: number;
    readonly rejectedContextRefCount: number;
  };
}

export interface MaterializeHandoffContextPackageInput {
  readonly assemblyPlan: ContextAssemblyPlan;
}

export interface BuildHandoffContextPackageUseCase {
  plan(input: BuildHandoffContextPackagePlanInput): BuildHandoffContextPackagePlanOutput;
  materialize(input: MaterializeHandoffContextPackageInput): HandoffContextPackage | undefined;
}

export interface HandoffTraceEventProjection {
  readonly type:
    | 'continuation_loaded'
    | 'handoff_package_created'
    | 'handoff_context_filtered'
    | 'handoff_revision_recorded'
    | 'handoff_reload_loaded'
    | 'handoff_reload_deferred'
    | 'handoff_reload_requested';
  readonly stateId?: string;
  readonly packageId?: string;
  readonly toAgentId?: string;
  readonly requestId?: string;
  readonly severity?: string;
  readonly missingEvidence?: readonly string[];
  readonly status?: string;
  readonly reusedRefs?: number;
  readonly staleRefs?: number;
  readonly removedRefs?: number;
  readonly reasons?: readonly string[];
  readonly version?: number;
  readonly reason?: string;
  readonly route?: ChatRuntimeRoute;
}
