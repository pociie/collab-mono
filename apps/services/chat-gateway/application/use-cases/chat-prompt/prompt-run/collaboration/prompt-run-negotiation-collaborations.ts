import type {
  CoordinationNegotiationSessionRecord,
} from '../../../../../domain/coordination/index.js';

export interface NegotiationSessions {
  open(session: CoordinationNegotiationSessionRecord): CoordinationNegotiationSessionRecord;
}
