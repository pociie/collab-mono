import {
  createMergeDynamicWorkflowConsensusUseCase,
} from '../application/use-cases/merge-dynamic-workflow-consensus-use-case.js';
import {
  createPrepareCompanionAgentTurnUseCase,
} from '../application/use-cases/prepare-companion-agent-turn-use-case.js';
import {
  createPrepareDynamicWorkflowExecutionUseCase,
} from '../application/use-cases/prepare-dynamic-workflow-execution-use-case.js';
import type {
  MergeDynamicWorkflowConsensus,
} from '../application/ports/inbound/merge-dynamic-workflow-consensus.js';
import type {
  PrepareCompanionAgentTurn,
} from '../application/ports/inbound/prepare-companion-agent-turn.js';
import type {
  PrepareDynamicWorkflowExecution,
} from '../application/ports/inbound/prepare-dynamic-workflow-execution.js';

export interface DynamicWorkflowPreparationUseCases {
  readonly prepareCompanionAgentTurn: PrepareCompanionAgentTurn;
  readonly prepareDynamicWorkflowExecution: PrepareDynamicWorkflowExecution;
  readonly mergeDynamicWorkflowConsensus: MergeDynamicWorkflowConsensus;
}

export function dynamicWorkflowPreparationUseCases(): DynamicWorkflowPreparationUseCases {
  return {
    prepareCompanionAgentTurn: createPrepareCompanionAgentTurnUseCase(),
    prepareDynamicWorkflowExecution: createPrepareDynamicWorkflowExecutionUseCase(),
    mergeDynamicWorkflowConsensus: createMergeDynamicWorkflowConsensusUseCase(),
  };
}
