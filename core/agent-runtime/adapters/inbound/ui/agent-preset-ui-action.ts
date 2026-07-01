import type {
  AgentTier,
} from '../../../domain/agent-definition/agent-definition.js';
import type {
  HandoffSpec,
} from '../../../domain/workflow-declaration/handoff-spec.js';
import type {
  WorkflowSpec,
} from '../../../domain/workflow-declaration/workflow-spec.js';
import type {
  ExecutionPolicy,
} from '../../../domain/workflow-declaration/execution-policy.js';
import type {
  HarnessMetricId,
} from '../../../domain/preset/harness-metric-config.js';

export type AgentPresetUiAction =
  | { kind: 'agent.define'; id: string; tier: AgentTier; name: string; role: string; baseAgentId?: string }
  | { kind: 'agent.scope.extend'; agentId: string; scopeId: string }
  | { kind: 'agent.scope.narrow'; agentId: string; scopeId: string }
  | { kind: 'agent.instruction.override'; agentId: string; instruction: string }
  | { kind: 'agent.skill.add'; agentId: string; skill: string }
  | { kind: 'agent.skill.remove'; agentId: string; skill: string }
  | { kind: 'agent.mcp.connect'; agentId: string; mcp: string }
  | { kind: 'agent.mcp.disconnect'; agentId: string; mcp: string }
  | { kind: 'agent.init_script.update'; agentId: string; script: string }
  | { kind: 'agent.sync'; baseAgentId: string }
  | { kind: 'workflow.declare'; id: string; fromAgentId: string; toAgentId: string; handoff: HandoffSpec }
  | { kind: 'workflow.artifacts.refresh'; declarationId: string }
  | { kind: 'workflow.spec.adjust'; declarationId: string; spec: Partial<WorkflowSpec> }
  | { kind: 'workflow.policy.adjust'; declarationId: string; policy: Partial<ExecutionPolicy> }
  | { kind: 'workflow.script.edit'; declarationId: string; script: string }
  | { kind: 'workflow.markdown.edit'; declarationId: string; doc: string }
  | { kind: 'metric.configure'; updates: { id: HarnessMetricId; enabled: boolean; warnThresholdOverride?: string }[] }
  | { kind: 'improvement.apply'; proposalId: string }
  | { kind: 'improvement.rollback'; appliedImprovementId: string };
