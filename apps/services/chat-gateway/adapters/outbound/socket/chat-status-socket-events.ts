import type {
  PromptRunRuntimeInspectionResult,
  PromptRunSessionSearchResults,
} from '../../../domain/prompt-run/index.js';
import type {
  RunStatusSnapshot,
} from '../../../domain/prompt-run/index.js';
import type {
  WorkflowModification,
} from '../../../domain/workflow-modification/index.js';
import type {
  ClientSocketEvent,
} from './client-socket-event.js';

export class ChatStatusSocketEvents {
  static runStatusSnapshot(snapshot: RunStatusSnapshot): ClientSocketEvent {
    return {
      event: 'run_status_snapshot',
      payload: { snapshot },
    };
  }

  static runtimeInspection(inspection: PromptRunRuntimeInspectionResult): ClientSocketEvent {
    return {
      event: 'runtime_inspection',
      payload: inspection,
    };
  }

  static sessionSearchResults(results: PromptRunSessionSearchResults): ClientSocketEvent {
    return {
      event: 'session_search_results',
      payload: results,
    };
  }

  static workflowModificationProposed(
    modification: WorkflowModification | null,
  ): ClientSocketEvent {
    return {
      event: 'workflow_modification_proposed',
      payload: { modification },
    };
  }
}
