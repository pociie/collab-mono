import type {
  ChatPromptClientPort,
} from '../../../../ports/client/chat-client-port.js';
import {
  type PromptRunRuntimeClaimBindingInput,
  type PromptRunRuntimeClaimBindingResult,
  PromptRunRuntimeClaimBinding,
} from './prompt-run-runtime-claim-binding.js';

import type {
  RuntimeClaimBindingCollaboration,
} from '../../../../ports/outbound/run/run-state-collaboration.js';

export class PromptRunRuntimeClaimSettlement {
  private constructor(private readonly binding: PromptRunRuntimeClaimBinding) {}

  static from(input: {
    readonly client: ChatPromptClientPort;
    readonly runs: RuntimeClaimBindingCollaboration;
  }): PromptRunRuntimeClaimSettlement {
    return new PromptRunRuntimeClaimSettlement(PromptRunRuntimeClaimBinding.from(input));
  }

  settle(input: PromptRunRuntimeClaimBindingInput): PromptRunRuntimeClaimBindingResult {
    return this.binding.bind(input);
  }
}
