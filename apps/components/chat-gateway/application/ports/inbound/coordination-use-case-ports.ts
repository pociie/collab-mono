import type {
  ChatPromptClientConnectionPort,
} from '../client/chat-client-port.js';
import type {
  CoordinationDecisionAction,
} from '../../../domain/coordination/index.js';

export const RESOLVE_NEGOTIATION = Symbol('RESOLVE_NEGOTIATION');
export const RESOLVE_COORDINATION = Symbol('RESOLVE_COORDINATION');
export const SUBMIT_COORDINATION_RESPONSE = Symbol('SUBMIT_COORDINATION_RESPONSE');

export interface CoordinationResponseSubmissionCommandRequest {
  readonly sessionId?: string;
  readonly responderId?: string;
  readonly response?: unknown;
}

export interface NegotiationResolutionCommandRequest {
  readonly sessionId?: string;
  readonly approved?: boolean;
}

export interface CoordinationResolutionCommandRequest {
  readonly coordinationId?: string;
  readonly sessionId?: string;
  readonly approved?: boolean;
  readonly resolution?: {
    readonly action?: CoordinationDecisionAction;
  };
}

export interface ResolveNegotiation {
  resolveNegotiation(
    client: ChatPromptClientConnectionPort,
    input: NegotiationResolutionCommandRequest,
  ): void;
}

export interface ResolveCoordination {
  resolveCoordination(
    client: ChatPromptClientConnectionPort,
    input: CoordinationResolutionCommandRequest,
  ): void;
}

export interface SubmitCoordinationResponse {
  submitResponse(
    client: ChatPromptClientConnectionPort,
    input: CoordinationResponseSubmissionCommandRequest,
  ): void;
}
