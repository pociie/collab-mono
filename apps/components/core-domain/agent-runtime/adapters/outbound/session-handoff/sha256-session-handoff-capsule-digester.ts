import { createHash } from 'node:crypto';
import type { SessionHandoffCapsuleDigester } from '../../../application/ports/outbound/session-handoff-capsule-digester.js';
import type {
  SessionHandoffCapsuleSnapshot,
  SessionHandoffSha256Digest,
} from '../../../domain/session-handoff/index.js';

export function canonicalSessionHandoffJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonicalSessionHandoffJson).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.entries(value as Record<string, unknown>)
      .filter(([, item]) => item !== undefined)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, item]) => `${JSON.stringify(key)}:${canonicalSessionHandoffJson(item)}`)
      .join(',')}}`;
  }
  return JSON.stringify(value);
}

export function sha256SessionHandoffDigest(value: string | Uint8Array): string {
  return createHash('sha256').update(value).digest('hex');
}

export class Sha256SessionHandoffCapsuleDigester implements SessionHandoffCapsuleDigester {
  async digest(capsule: SessionHandoffCapsuleSnapshot): Promise<SessionHandoffSha256Digest> {
    return `sha256:${sha256SessionHandoffDigest(canonicalSessionHandoffJson(capsule))}`;
  }
}
