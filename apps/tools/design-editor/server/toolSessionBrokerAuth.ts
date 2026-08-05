import { createHmac, timingSafeEqual } from 'node:crypto';
import {
  createToolRedemptionAuthPayload,
  createToolRevocationAuthPayload,
} from '@collab/app-tool-runtime';

const MINIMUM_SHARED_SECRET_LENGTH = 32;
const MAX_CLOCK_SKEW_MS = 30_000;

export function signToolSessionRedemption(input: {
  timestamp: string;
  toolOrigin: string;
  provisioningToken: string;
  secret: string;
}): string {
  const secret = validSecret(input.secret);
  const payload = createToolRedemptionAuthPayload(input);
  return `v1:${createHmac('sha256', secret).update(payload).digest('base64url')}`;
}

export function verifyToolSessionRevocation(input: {
  timestamp?: string;
  signature?: string;
  toolOrigin: string;
  credentialRevision: string;
  secret?: string;
  now?: () => number;
}): boolean {
  const timestamp = input.timestamp?.trim();
  const signature = input.signature?.trim();
  if (!timestamp || !signature) return false;
  const requestedAt = Number(timestamp);
  if (
    !Number.isSafeInteger(requestedAt) ||
    Math.abs((input.now ?? Date.now)() - requestedAt) > MAX_CLOCK_SKEW_MS
  ) {
    return false;
  }
  let expected: string;
  try {
    const secret = validSecret(input.secret);
    const payload = createToolRevocationAuthPayload({
      timestamp,
      toolOrigin: input.toolOrigin,
      credentialRevision: input.credentialRevision,
    });
    expected = createHmac('sha256', secret).update(payload).digest('base64url');
  } catch {
    return false;
  }
  const supplied = signature.startsWith('v1:') ? signature.slice(3) : '';
  if (supplied.length !== expected.length) return false;
  return timingSafeEqual(Buffer.from(supplied), Buffer.from(expected));
}

function validSecret(secret: string | undefined): string {
  const value = secret?.trim();
  if (!value || value.length < MINIMUM_SHARED_SECRET_LENGTH) {
    throw new Error('Tool launch redemption secret must contain at least 32 characters.');
  }
  return value;
}
