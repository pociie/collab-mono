// Inbound port — Context Inspection.
//
// Chat Gateway가 manifest를 만든 뒤 호출해 context 품질(budget/누락/위험/경계오염)을 판단한다.
// 판단 로직은 features/agent-runtime 안에만 둔다(상위 문서 §8). LLM 호출 없이 결정론적 규칙으로 1차 판단.
//
// 설계 문서: resources/plan/context-engineering-context-inspection.md

import type { WorkflowAIToolPolicy } from '../outbound/workflow-ai-client.js';
import type { BudgetReport } from '../../context-budget.js';

export type ContextAgentRole = 'orchestrator' | 'sub_agent';

export type ContextRequestIntent = 'workspace_edit' | 'status_query' | 'model_response';

export interface LoadedContextItem {
  readonly kind: string;
  readonly label: string;
  readonly path?: string;
  readonly excerpt?: string;
}

export interface InspectContextHandoff {
  readonly fromAgentId?: string;
  readonly toAgentId?: string;
  readonly trigger?: string;
  readonly context?: string;
}

export interface InspectContextInput {
  readonly requestRefId: string;
  readonly runId?: string;
  readonly agentRole: ContextAgentRole;
  readonly model?: string;
  readonly toolPolicy: WorkflowAIToolPolicy;
  readonly loadedContext: readonly LoadedContextItem[];
  readonly handoff?: InspectContextHandoff;
  // gateway가 full content 크기로 계산해 주입. 없으면 use-case가 excerpt 길이로 근사한다.
  readonly budgetReport?: BudgetReport;
  readonly expectedOutputContract?: string;
  readonly intent?: ContextRequestIntent;
}

export type ContextInspectionStatus = 'sufficient' | 'warning' | 'insufficient';

export interface ContextFinding {
  readonly code: string;
  readonly message: string;
  readonly refLabel?: string;
}

export interface ContextInspectionReport {
  readonly status: ContextInspectionStatus;
  readonly budget: {
    readonly usedByKind: Readonly<Record<string, number>>;
    readonly exceededKinds: readonly string[];
  };
  readonly missingContext: readonly ContextFinding[];
  readonly riskyContext: readonly ContextFinding[];
  readonly misplacedContext: readonly ContextFinding[];
  readonly recommendations: readonly string[];
  readonly traceSummary: string;
}

export interface InspectContext {
  conduct(input: InspectContextInput): ContextInspectionReport;
}
