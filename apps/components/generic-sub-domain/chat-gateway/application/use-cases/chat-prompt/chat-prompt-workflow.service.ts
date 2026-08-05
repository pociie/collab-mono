import type { ContextEvidenceContinuationCommand } from '../../../domain/coordination/index.js';
import { PromptRunContinuationRejectionResponse } from './prompt-run/response/prompt-run-continuation-rejection-response.js';
import type { PromptRunSubmissionWorkflows } from './prompt-run/submission/prompt-run-submission-workflows.service.js';
import type { SubmitPromptRequest } from '../../ports/inbound/prompt-submission-use-case-ports.js';
import { ContinuablePromptRequests } from './prompt-run/context/context-evidence-continuation.js';
import type { PromptRunShadowModeContinuationTransferCoordinator } from './prompt-run/context/prompt-run-shadow-mode-continuation-transfer-coordinator.js';
import type { ReplyErrorPublisher } from '../../ports/outbound/publisher/chat-prompt-client-publisher.js';
import type { ChatPromptClientConnectionPort } from '../../ports/client/chat-client-port.js';
import type { SubmitPrompt } from '../../ports/inbound/prompt-submission-use-case-ports.js';

export class ChatPromptWorkflowService implements SubmitPrompt {
  private readonly continuableRequests = new ContinuablePromptRequests();

  constructor(
    private readonly clientPublisher: ReplyErrorPublisher,
    private readonly submissions: PromptRunSubmissionWorkflows,
    private readonly continuationTransfers: PromptRunShadowModeContinuationTransferCoordinator,
  ) {}

  requestRefById(requestRefId: string) {
    return this.continuableRequests.requestRefById(requestRefId);
  }

  taskRefByRequestId(requestRefId: string) {
    return this.continuableRequests.taskRefByRequestId(requestRefId);
  }

  async resumeWithContextEvidence(
    client: ChatPromptClientConnectionPort,
    command: ContextEvidenceContinuationCommand,
  ): Promise<boolean> {
    const continuation = this.continuableRequests.prepareContinuation(command);
    return continuation.match<Promise<boolean>>({
      missingOriginalRequest: async requestRef => {
        PromptRunContinuationRejectionResponse.from({
          clientPublisher: this.clientPublisher,
        }).publishMissingOriginalRequest({
          client,
          requestRef,
        });
        return false;
      },
      ready: async request => {
        const transfer = this.continuationTransfers.prepareReady({
          command,
          request,
          connectionId: client.id,
        });
        const submission = this.submissions.create(this.continuableRequests);
        if (transfer.lane === 'reserved') {
          await submission.sendReservedContinuation(client, request, transfer.carrier);
        } else {
          await submission.send(client, request);
        }
        return true;
      },
    });
  }

  async send(client: ChatPromptClientConnectionPort, request: SubmitPromptRequest): Promise<void> {
    await this.submissions.create(this.continuableRequests).send(client, request);
  }
}
