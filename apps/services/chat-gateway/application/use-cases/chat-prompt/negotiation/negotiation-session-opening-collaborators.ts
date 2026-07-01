import {
  gatewayReferenceId,
} from '../support/gateway-reference-id.js';

export interface NegotiationSessionIdProvider {
  (): string;
}

export const systemNegotiationSessionId = (): string =>
  gatewayReferenceId('nego');
