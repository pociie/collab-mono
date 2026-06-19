// Domain — dependency-free types first
export * from './domain/document.js';
export * from './domain/mission.js';
export * from './domain/mission-policy.js';
export * from './domain/workflow-output.js';
export * from './domain/adjustment-interaction.js';
export * from './domain/adjustment-request.js';
export * from './domain/workflow-execution.js';
export * from './domain/goal-workspace.js';
export * from './domain/goal-workspace-policy.js';

// Domain — view-model
export type {
  AgentWorkflow,
  AgentWorkflowStep,
  AgentWorkflowStatus,
  AdjustmentRequest as AgentWorkflowAdjustmentRequest,
  AdjustmentOption as AgentWorkflowAdjustmentOption,
  AdjustmentInteraction as AgentWorkflowAdjustmentInteraction,
  AdjustmentFeedback,
  AdjustmentField,
  AdjustmentReviewItem,
  WorkflowOutput as AgentWorkflowOutput,
  WorkflowOutputKind,
  PromptTemplateSummary,
} from './domain/view-model/agent-workflow.js';

// Application — inbound ports
export type { CompileDocument } from './application/ports/inbound/compile-document.js';
export {
  CreateMissionDraftContract,
  CreateMissionDraftInputSchema,
} from './application/ports/inbound/create-mission-draft.js';
export type {
  CreateMissionDraft,
  CreateMissionDraftInput,
} from './application/ports/inbound/create-mission-draft.js';
export {
  bindInbound,
  defineInboundContract,
} from './application/ports/inbound/inbound-contract.js';
export type {
  InboundContract,
} from './application/ports/inbound/inbound-contract.js';
export type { OpenSavedMission } from './application/ports/inbound/open-saved-mission.js';
export type { GetGoalWorkspace } from './application/ports/inbound/get-goal-workspace.js';
export type { GetMissionGoalsWorkspace } from './application/ports/inbound/get-mission-goals-workspace.js';
export type { WorkflowEventListener } from './application/ports/inbound/workflow-event-listener.js';

// Application — outbound ports
export type { DocumentCompilerPort } from './application/ports/outbound/document-compiler.js';
export type { SavedMissionReader } from './application/ports/outbound/saved-mission-reader.js';
export type { GoalWorkspaceReader } from './application/ports/outbound/goal-workspace-reader.js';
export type { WorkflowEventJournal } from './application/ports/outbound/workflow-event-journal.js';
export type {
  MissionGoalSummaryView,
  MissionWorkspaceSummaryReader,
  MissionWorkspaceSummaryView,
} from './application/ports/outbound/mission-workspace-summary-reader.js';
export type {
  DashboardActiveDocumentView,
  DashboardDocumentCategoryView,
  DashboardDocumentView,
  WorkspaceDashboardOverviewReader,
  WorkspaceDashboardOverviewView,
} from './application/ports/outbound/dashboard-overview-reader.js';

// Application — use-case factories
export { createCompileDocumentUseCase } from './application/use-cases/compile-document-use-case.js';
export { createMissionDraftUseCase } from './application/use-cases/create-mission-draft-use-case.js';
export { createOpenSavedMissionUseCase } from './application/use-cases/open-saved-mission-use-case.js';
export { createGetGoalWorkspaceUseCase } from './application/use-cases/get-goal-workspace-use-case.js';
export { createGetMissionGoalsWorkspaceUseCase } from './application/use-cases/get-mission-goals-workspace-use-case.js';

// Composition
export { createWorkspaceDocumentActions } from './composition/create-workspace-document-actions.js';
export type {
  HandleWorkspaceDocumentActionInput,
  CreateWorkspaceDocumentActionsInput,
} from './composition/create-workspace-document-actions.js';
