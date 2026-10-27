import type {
  SubmitContextResponse,
  SubmitContextResponseCommand,
} from '../../../ports/inbound/context-required-use-case-ports.js';
import type { ContextRequiredWorkflow } from '../../../ports/outbound/hitl/context-required-workflow.js';

export class ContextRequiredResponseSubmission implements SubmitContextResponse {
  constructor(private readonly workflow: ContextRequiredWorkflow) {}

  async conduct(input: SubmitContextResponseCommand): Promise<void> {
    await this.workflow.resume({
      connectionId: input.connectionId,
      contextRequestId: input.contextRequestId,
      requestRefId: input.requestRefId,
      response: {
        disposition: input.disposition,
        ...(input.content ? { content: input.content } : {}),
      },
    });
  }
}
