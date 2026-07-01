// Inbound port — Context Inspection.
//
// Chat Gateway가 manifest를 만든 뒤 호출해 context 품질(budget/누락/위험/경계오염)을 판단한다.
// 판단 로직은 features/agent-runtime 안에만 둔다(상위 문서 §8). LLM 호출 없이 결정론적 규칙으로 1차 판단.
//
// 설계 문서: resources/plan/context-engineering-context-inspection.md

import type { WorkflowAIToolPolicy } from '../outbound/workflow-ai-client.js';
import type {
  BudgetReport,
  RuntimeContextFinding,
  RuntimeContextInspectionAgentRole,
  RuntimeContextInspectionHandoff,
  RuntimeContextInspectionIntent,
  RuntimeContextInspectionLoadedItem,
  RuntimeContextInspectionReport,
  RuntimeContextInspectionStatus,
} from '../../../domain/context-package/index.js';

export type ContextAgentRole = RuntimeContextInspectionAgentRole;

export type ContextRequestIntent = RuntimeContextInspectionIntent;

export type LoadedContextItem = RuntimeContextInspectionLoadedItem;

export type InspectContextHandoff = RuntimeContextInspectionHandoff;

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

export type ContextInspectionStatus = RuntimeContextInspectionStatus;

export type ContextFinding = RuntimeContextFinding;

export type ContextInspectionReport = RuntimeContextInspectionReport;

export interface InspectContext {
  conduct(input: InspectContextInput): ContextInspectionReport;
}
