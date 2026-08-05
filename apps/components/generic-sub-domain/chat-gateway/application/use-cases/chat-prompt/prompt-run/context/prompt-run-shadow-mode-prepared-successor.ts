import type { ContextEvidenceContinuationCommand } from '../../../../../domain/coordination/index.js';
import type {
  PromptRunShadowModeClaimedPrincipal,
  PromptRunShadowModePreparedSuccessorIssuer,
  PromptRunShadowModePreparedSuccessorReceipt,
} from '../../../../ports/outbound/run/prompt-run-shadow-mode-binding-registry.js';
import type { ContinuablePromptRequests } from './context-evidence-continuation.js';

/** Dormant owner: only the actual ready branch can mint a prepared-successor proof. */
export class PromptRunShadowModePreparedSuccessorOwner {
  constructor(
    private readonly requests: ContinuablePromptRequests,
    private readonly issuer: PromptRunShadowModePreparedSuccessorIssuer,
  ) {}

  prepare(
    command: ContextEvidenceContinuationCommand,
    claimedPrincipal: PromptRunShadowModeClaimedPrincipal,
  ): PromptRunShadowModePreparedSuccessorReceipt | undefined {
    return this.requests.prepareContinuation(command).match({
      missingOriginalRequest: () => undefined,
      ready: request =>
        this.issuer.issue({
          request: {
            requestRefId: request.requestRef.id,
            ...(request.taskRef === undefined ? {} : { taskRefId: request.taskRef.id }),
            teamId: request.teamId,
            userId: request.userId,
            content: request.content,
            ...(request.workspacePath === undefined
              ? {}
              : { candidateWorkspacePath: request.workspacePath }),
          },
          correlation: {
            originalRequestRefId: command.requestRefId,
            successorRequestRefId: request.requestRef.id,
            ...(request.taskRef === undefined ? {} : { successorTaskRefId: request.taskRef.id }),
            claimedPrincipal,
            coordinationId: command.coordinationId,
            originalOrchestratorRunId: command.orchestratorRunId,
            subAgentRunId: command.subAgentRunId,
          },
        }),
    });
  }
}
