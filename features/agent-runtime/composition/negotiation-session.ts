import {
  createRunNegotiationSessionUseCase,
} from '../application/use-cases/run-negotiation-session-use-case.js';
import type {
  RunNegotiationSession,
} from '../application/ports/inbound/run-negotiation-session.js';
import {
  RuntimeNegotiationResolutionPolicy,
} from '../domain/runtime-session/index.js';

export interface NegotiationSessionUseCases {
  readonly runNegotiationSession: RunNegotiationSession;
}

export function negotiationSessionUseCases(): NegotiationSessionUseCases {
  return {
    runNegotiationSession: createRunNegotiationSessionUseCase({
      policy: new RuntimeNegotiationResolutionPolicy(),
    }),
  };
}
