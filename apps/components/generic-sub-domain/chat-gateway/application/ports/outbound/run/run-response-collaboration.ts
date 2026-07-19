import type {
  ConsensusGateTraceCollaboration,
  ConsensusTraceRecorder,
  ManifestRecordingCollaboration,
  OrchestratorRunCompletionCollaboration,
  RunFailureCollaboration,
  RunStatusReporter,
  RunTraceCollaboration,
  RuntimeStreamCollaboration,
  SubAgentRunCompletionCollaboration,
  SubAgentRunCreator,
  SubAgentRunOpeningCollaboration,
} from './run-state-collaboration.js';

export interface DynamicWorkflowRunMaterializationCollaboration
  extends SubAgentRunCreator, ManifestRecordingCollaboration {}
export interface DynamicWorkflowCompanionExecutionCollaboration
  extends RuntimeStreamCollaboration, SubAgentRunCompletionCollaboration {}
export interface RuntimeTextExecutionCollaboration
  extends RuntimeStreamCollaboration, SubAgentRunCompletionCollaboration {}
export interface StatusReportCompletionCollaboration
  extends ConsensusGateTraceCollaboration,
    SubAgentRunCompletionCollaboration,
    OrchestratorRunCompletionCollaboration {}
export interface ModelReplyCompletionCollaboration
  extends DynamicWorkflowRunMaterializationCollaboration,
    DynamicWorkflowCompanionExecutionCollaboration,
    ConsensusTraceRecorder,
    OrchestratorRunCompletionCollaboration {}
export interface ModelReplyAnswerGenerationCollaboration
  extends RuntimeStreamCollaboration,
    SubAgentRunCompletionCollaboration,
    DynamicWorkflowRunMaterializationCollaboration,
    DynamicWorkflowCompanionExecutionCollaboration,
    ConsensusTraceRecorder,
    OrchestratorRunCompletionCollaboration {}
export interface ModelReplyResponseCollaboration
  extends SubAgentRunOpeningCollaboration,
    RunTraceCollaboration,
    ManifestRecordingCollaboration,
    RunFailureCollaboration,
    ModelReplyAnswerGenerationCollaboration {}
export interface StatusReportAnswerGenerationCollaboration
  extends RuntimeStreamCollaboration,
    SubAgentRunCompletionCollaboration,
    ConsensusGateTraceCollaboration,
    OrchestratorRunCompletionCollaboration,
    RunStatusReporter {}
export interface StatusReportResponseCollaboration
  extends SubAgentRunOpeningCollaboration,
    ManifestRecordingCollaboration,
    RunFailureCollaboration,
    StatusReportAnswerGenerationCollaboration {}
