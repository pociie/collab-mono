import type { Provider } from '@nestjs/common';
import {
  coordinationFlowUseCases,
} from '@collab/feature-conversation/composition';
import {
  RESOLVE_COORDINATION_APPROVAL,
} from '../application/ports/inbound/chat-conversation-use-case-ports.js';

export const CONVERSATION_COORDINATION_PROVIDERS: Provider[] = [
  {
    provide: RESOLVE_COORDINATION_APPROVAL,
    useFactory: () => coordinationFlowUseCases().resolveCoordinationApproval,
  },
];
