import type { AgentRuntimeUserProfile } from '../../runtime-agent-profile.js';
import type { ChatRuntimeManifestSnapshot } from '../../chat-runtime-manifest.js';
import type { ContextAssemblyPlan, HandoffContextPackage } from '../../chat-runtime-assembly.js';
import type { ContextInspectionReport } from '../inbound/inspect-context.js';
import type {
  AgentCapabilityCard,
  MaterializedDynamicWorkflowPlan,
} from '../inbound/plan-dynamic-workflow.js';
import type { HandoffReloadPlan, SessionContinuationState } from '../../../domain/handoff/index.js';
import type { WorkflowObservation } from '../../../domain/quality/index.js';
import type {
  WorkflowAIChatMessage,
  WorkflowAIReasoningEffort,
  WorkflowAIToolPolicy,
} from './workflow-ai-client.js';
import type { RuntimePolicyHookResult } from '../../runtime-policy-hooks.js';
import type { RuntimeFilesystemSandboxPolicy } from '../../runtime-filesystem-sandbox.js';
import type { RuntimeToolProjection } from '../../runtime-tool-projection.js';
import type { RuntimeRouteSession } from '../../../domain/execution-configuration/runtime-route-session.js';

export type ExecutionSurface = 'local_cli' | 'openai_agents_sdk' | 'strands_agents_sdk';

export type RuntimeExecutionRoute =
  | 'status_query'
  | 'workspace_edit_plan'
  | 'model_response'
  | 'context_request'
  | 'approval_flow'
  | 'agent_configuration'
  | 'workflow_management'
  | 'failure_recovery';

export type RuntimeOutputContract =
  | { readonly kind: 'text'; readonly summary?: string }
  | {
      readonly kind: 'structured';
      readonly schemaName?: string;
      readonly schema?: Record<string, unknown>;
    }
  | { readonly kind: 'workspace_edit_plan'; readonly requiresApproval: true };

export interface AgentExecutionSelection {
  readonly surface: ExecutionSurface;
  readonly framework?: 'openai_agents' | 'strands';
  readonly modelProviderId: string;
  readonly model: string;
  readonly reasoningEffort?: WorkflowAIReasoningEffort;
  readonly fallbackSurfaces: readonly ExecutionSurface[];
  readonly reason: string;
}

export interface AgentRuntimeDriverCapabilities {
  readonly nativeHandoff: boolean;
  readonly nativeMcp: boolean;
  readonly nativeGuardrails: boolean;
  readonly dynamicWorkflow: boolean;
  readonly structuredOutput: boolean;
  readonly streaming: boolean;
}

export interface AgentRuntimeDriverExecutionInput {
  readonly runId: string;
  readonly requestRefId: string;
  readonly route: RuntimeExecutionRoute;
  readonly instruction: string;
  readonly system?: string;
  readonly history: readonly WorkflowAIChatMessage[];
  readonly manifest: ChatRuntimeManifestSnapshot;
  readonly assemblyPlan: ContextAssemblyPlan;
  readonly handoffPackage?: HandoffContextPackage;
  readonly continuationState?: SessionContinuationState;
  readonly handoffReloadPlan?: HandoffReloadPlan;
  readonly dynamicWorkflow?: MaterializedDynamicWorkflowPlan;
  readonly dynamicWorkflowCapabilityCards?: readonly AgentCapabilityCard[];
  readonly toolPolicy: WorkflowAIToolPolicy;
  readonly runtimeSandbox?: RuntimeFilesystemSandboxPolicy;
  readonly outputContract: RuntimeOutputContract;
  readonly agentProfile?: AgentRuntimeUserProfile;
  readonly selection: AgentExecutionSelection;
  /** Private full-execution A4 carrier; never emitted in driver events. */
  readonly runtimeRouteSession?: RuntimeRouteSession;
  /** Process-local cancellation carrier; never emitted or serialized. */
  readonly cancellationSignal?: AbortSignal;
}

export type AgentRuntimeOutput =
  | {
      readonly kind: 'text';
      readonly content: string;
      readonly summary?: string;
    }
  | {
      readonly kind: 'structured';
      readonly value: unknown;
      readonly summary?: string;
    }
  | {
      readonly kind: 'workspace_edit_plan';
      readonly value: unknown;
      readonly summary?: string;
      readonly requiresApproval: true;
    };

export type AgentRuntimeDriverEvent =
  | {
      readonly type: 'driver_selected';
      readonly surface: ExecutionSurface;
      readonly reason: string;
    }
  | { readonly type: 'runtime_manifest_snapshot'; readonly manifest: ChatRuntimeManifestSnapshot }
  | { readonly type: 'context_assembly'; readonly assemblyPlan: ContextAssemblyPlan }
  | { readonly type: 'runtime_tools_projected'; readonly projection: RuntimeToolProjection }
  | { readonly type: 'context_inspection'; readonly report: ContextInspectionReport }
  | { readonly type: 'continuation_loaded'; readonly state: SessionContinuationState }
  | { readonly type: 'handoff_package_created'; readonly package: HandoffContextPackage }
  | {
      readonly type: 'handoff_reload_loaded';
      readonly plan: HandoffReloadPlan;
      readonly packageId: string;
    }
  | {
      readonly type: 'handoff_reload_deferred';
      readonly plan: HandoffReloadPlan;
      readonly reason: string;
    }
  | { readonly type: 'guardrail'; readonly decision: RuntimePolicyHookResult }
  | {
      readonly type: 'tool_call';
      readonly toolName: string;
      readonly status: 'running' | 'success' | 'failed';
      readonly detail?: unknown;
    }
  | { readonly type: 'model_trace'; readonly label: string; readonly detail?: unknown }
  | { readonly type: 'model_started'; readonly providerId: string; readonly model: string }
  | { readonly type: 'reasoning_delta'; readonly text: string }
  | { readonly type: 'text_delta'; readonly text: string }
  | { readonly type: 'output_created'; readonly output: AgentRuntimeOutput }
  | { readonly type: 'workflow_observation_recorded'; readonly observation: WorkflowObservation };

export interface AgentRuntimeDriverResult {
  readonly runId: string;
  readonly surface: ExecutionSurface;
  readonly output: AgentRuntimeOutput;
  readonly events: readonly AgentRuntimeDriverEvent[];
}

export interface AgentRuntimeDriver {
  readonly surface: ExecutionSurface;
  readonly capabilities: AgentRuntimeDriverCapabilities;

  stream(input: AgentRuntimeDriverExecutionInput): AsyncIterable<AgentRuntimeDriverEvent>;
  run(input: AgentRuntimeDriverExecutionInput): Promise<AgentRuntimeDriverResult>;
}

export interface AgentRuntimeDriverFactory {
  create(selection: AgentExecutionSelection): AgentRuntimeDriver;
}
