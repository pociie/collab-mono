export const TOOL_REDEMPTION_AUTH_VERSION = 'collab-tool-redemption/v1' as const;
export const TOOL_REVOCATION_AUTH_VERSION = 'collab-tool-revocation/v1' as const;

export function createToolRedemptionAuthPayload(input: {
  timestamp: string;
  toolOrigin: string;
  provisioningToken: string;
}): string {
  if (!/^\d{13}$/u.test(input.timestamp)) {
    throw new Error('Tool redemption timestamp must be epoch milliseconds.');
  }
  const origin = new URL(input.toolOrigin).origin;
  if (origin !== input.toolOrigin) {
    throw new Error('Tool redemption origin must be canonical.');
  }
  if (!input.provisioningToken.trim() || input.provisioningToken.length > 512) {
    throw new Error('Tool redemption provisioning token is invalid.');
  }
  return [TOOL_REDEMPTION_AUTH_VERSION, input.timestamp, origin, input.provisioningToken].join(
    '\n',
  );
}

export function createToolRevocationAuthPayload(input: {
  timestamp: string;
  toolOrigin: string;
  credentialRevision: string;
}): string {
  if (!/^\d{13}$/u.test(input.timestamp)) {
    throw new Error('Tool revocation timestamp must be epoch milliseconds.');
  }
  const origin = new URL(input.toolOrigin).origin;
  if (origin !== input.toolOrigin) {
    throw new Error('Tool revocation origin must be canonical.');
  }
  if (!input.credentialRevision.trim() || input.credentialRevision.length > 512) {
    throw new Error('Tool revocation credential revision is invalid.');
  }
  return [TOOL_REVOCATION_AUTH_VERSION, input.timestamp, origin, input.credentialRevision].join(
    '\n',
  );
}
