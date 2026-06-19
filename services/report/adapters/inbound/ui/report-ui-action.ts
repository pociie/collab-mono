import type {
  AcceptDecisionCommand,
  AttachEvidenceCommand,
  CaptureReportOutlineCommand,
  CaptureWorkflowSnapshotCommand,
  CompletePublicationCommand,
  InitializeReportCommand,
  OpenReviewSessionCommand,
  PreparePublicationCommand,
  RecordFeedbackCommand,
  ReportCommandPort,
  ResolveFeedbackCommand,
  SubmitWorkspaceResultCommand,
} from '../../../application/ports/inbound/report-command-port.js';
import type { ReportReaderPort } from '../../../application/ports/inbound/report-reader-port.js';
import { selectReportUiState } from './select-report-ui-state.js';
import type { ReportUiState } from './report-ui-state.js';

export type ReportUiAction =
  | { type: 'initialize'; command: InitializeReportCommand }
  | { type: 'capture_outline'; command: CaptureReportOutlineCommand }
  | { type: 'capture_workflow_snapshot'; command: CaptureWorkflowSnapshotCommand }
  | { type: 'submit_workspace_result'; command: SubmitWorkspaceResultCommand }
  | { type: 'open_review_session'; command: OpenReviewSessionCommand }
  | { type: 'record_feedback'; command: RecordFeedbackCommand }
  | { type: 'resolve_feedback'; command: ResolveFeedbackCommand }
  | { type: 'accept_decision'; command: AcceptDecisionCommand }
  | { type: 'attach_evidence'; command: AttachEvidenceCommand }
  | { type: 'prepare_publication'; command: PreparePublicationCommand }
  | { type: 'complete_publication'; command: CompletePublicationCommand };

type ActionType = ReportUiAction['type'];
type ActionOf<K extends ActionType> = Extract<ReportUiAction, { type: K }>;
type ActionHandler<K extends ActionType> = (
  command: ActionOf<K>['command'],
) => ReturnType<ReportCommandPort[keyof ReportCommandPort]>;
type ActionHandlers = { [K in ActionType]: ActionHandler<K> };

export type ReportUiDispatcher = {
  (action: ReportUiAction): Promise<ReportUiState>;
  read(reportId: string): Promise<ReportUiState | undefined>;
};

export const createReportUiDispatcher = (deps: {
  commands: ReportCommandPort;
  reader: ReportReaderPort;
}): ReportUiDispatcher => {
  const handlers = {
    initialize: deps.commands.initialize,
    capture_outline: deps.commands.captureOutline,
    capture_workflow_snapshot: deps.commands.captureWorkflowSnapshot,
    submit_workspace_result: deps.commands.submitWorkspaceResult,
    open_review_session: deps.commands.openReviewSession,
    record_feedback: deps.commands.recordFeedback,
    resolve_feedback: deps.commands.resolveFeedback,
    accept_decision: deps.commands.acceptDecision,
    attach_evidence: deps.commands.attachEvidence,
    prepare_publication: deps.commands.preparePublication,
    complete_publication: deps.commands.completePublication,
  } satisfies ActionHandlers;

  const dispatch = async (action: ReportUiAction): Promise<ReportUiState> => {
    const execute = handlers[action.type] as ActionHandler<ActionType>;
    return selectReportUiState(await execute(action.command as never));
  };
  dispatch.read = async (reportId: string): Promise<ReportUiState | undefined> => {
    const record = await deps.reader.read(reportId);
    return record ? selectReportUiState(record) : undefined;
  };
  return dispatch;
};

