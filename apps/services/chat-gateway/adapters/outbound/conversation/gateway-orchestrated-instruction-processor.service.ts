import { Injectable } from '@nestjs/common';

@Injectable()
export class GatewayOrchestratedInstructionProcessorService {
  conductSingle(
    _execution: unknown,
    _memory: unknown,
    _handle: (event: unknown) => void,
  ): void {
    // Runtime execution is owned by ChatPromptWorkflowService via send_chat_prompt.
  }

  conductPlan(
    _execution: unknown,
    _recipe: unknown,
    _memory: unknown,
    _handle: (event: unknown) => void,
  ): void {
    // Conversation commands record execution state; chat-gateway orchestrates agents separately.
  }

  halt(_executionId: string): void {
    // No in-process instruction processor work is owned by this adapter.
  }
}
