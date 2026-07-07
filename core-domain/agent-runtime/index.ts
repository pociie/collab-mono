// Agent runtime feature boundary.
//
// Import collaboration surfaces through explicit public subpaths:
//
// - @collab/feature-agent-runtime/inbound
// - @collab/feature-agent-runtime/read-model
// - @collab/feature-agent-runtime/runtime-orchestration
// - @collab/feature-agent-runtime/composition
//
// The root entry intentionally stays small so application code does not depend
// on a grab-bag barrel of domain internals, use-case factories, and adapters.

export const AGENT_RUNTIME_FEATURE_ID = 'agent-runtime' as const;

export type AgentRuntimeFeatureId = typeof AGENT_RUNTIME_FEATURE_ID;

export type * from './inbound.js';
export type * from './read-model.js';
export type {
  ContextFinding,
  ContextInspectionReport,
  ContextInspectionStatus,
  ContextRequestIntent,
  LoadedContextItem,
  DynamicWorkflowAgentCandidate,
  DynamicWorkflowEdge,
  DynamicWorkflowExpectedOutput,
} from './read-model.js';
export * as agentRuntimeComposition from './composition/index.js';
