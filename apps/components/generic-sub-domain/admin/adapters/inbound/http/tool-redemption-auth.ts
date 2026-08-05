import { createHmac, timingSafeEqual } from 'node:crypto';
import { createToolRedemptionAuthPayload } from '@collab/app-tool-runtime';

const MAX_CLOCK_SKEW_MS = 30_000;

export function verifyProductionToolRedemption(input: {
  timestamp?: string;
  signature?: string;
  toolOrigin?: string;
  provisioningToken: string;
  secret?: string;
  now?: () => number;
}): boolean {
  const timestamp = input.timestamp?.trim();
  const signature = input.signature?.trim();
  const toolOrigin = input.toolOrigin?.trim();
  const secret = input.secret?.trim();
  if (!timestamp || !signature || !toolOrigin || !secret || secret.length < 32) return false;
  const requestedAt = Number(timestamp);
  if (
    !Number.isSafeInteger(requestedAt) ||
    Math.abs((input.now ?? Date.now)() - requestedAt) > MAX_CLOCK_SKEW_MS
  ) {
    return false;
  }
  let payload: string;
  try {
    payload = createToolRedemptionAuthPayload({
      timestamp,
      toolOrigin,
      provisioningToken: input.provisioningToken,
    });
  } catch {
    return false;
  }
  const expected = createHmac('sha256', secret).update(payload).digest('base64url');
  const supplied = signature.startsWith('v1:') ? signature.slice(3) : '';
  if (supplied.length !== expected.length) return false;
  return timingSafeEqual(Buffer.from(supplied), Buffer.from(expected));
}
