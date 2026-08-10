import type {
  SessionHandoffCapsuleSnapshot,
  SessionHandoffSha256Digest,
} from '../../../domain/session-handoff/index.js';

export interface SessionHandoffCapsuleDigester {
  digest(capsule: SessionHandoffCapsuleSnapshot): Promise<SessionHandoffSha256Digest>;
}
