// Composition root: outbound adapters → use-cases → inbound listeners

// --- Document ---
export { EngineDocumentCompiler } from './adapters/outbound/engine/engine-document-compiler.js';

// --- Mission ---
export { createEngineSavedMissionReader } from './adapters/outbound/engine/create-engine-saved-mission-reader.js';
export { createMission } from './adapters/outbound/engine/project-saved-mission.js';

// --- Goal workspace projection ---
export {
  createGoalWorkspace,
  createMissionGoalsWorkspace,
} from './adapters/outbound/engine/project-goal-workspace.js';
export type {
  CreateGoalWorkspaceInput,
  CreateMissionGoalsWorkspaceInput,
  SessionStoreBridge,
} from './adapters/outbound/engine/project-goal-workspace.js';

// --- AgentWorkflow view-model projection ---
export { createAgentWorkflow } from './adapters/outbound/engine/project-agent-workflow.js';
export type { CreateAgentWorkflowInput } from './adapters/outbound/engine/project-agent-workflow.js';

// --- Cache ---
export { GoalWorkspaceCache } from './application/workspace-cache.js';
export type { CachedFeedbackEntry } from './application/workspace-cache.js';

// --- Event listeners ---
export { createWorkflowAdjustmentListener } from './adapters/inbound/event/workflow-adjustment-listener.js';
export type {
  WorkflowAdjustmentEventHandler,
  AdjustmentSettledEvent,
} from './adapters/inbound/event/workflow-adjustment-listener.js';
export { createWorkflowDeclarationListener } from './adapters/inbound/event/workflow-declaration-listener.js';
export type { WorkflowDeclarationEventHandler } from './adapters/inbound/event/workflow-declaration-listener.js';

// --- WorkflowEventJournal + Report flush ---
export { InMemoryWorkflowEventJournal } from './adapters/outbound/memory/in-memory-workflow-event-journal.js';
export { createReportEvidenceFlusher } from './adapters/outbound/report/report-evidence-flusher.js';
export type { ReportService } from './adapters/outbound/report/report-evidence-flusher.js';
export type { GoalFulfilled } from './domain/events/goal-fulfilled.js';
