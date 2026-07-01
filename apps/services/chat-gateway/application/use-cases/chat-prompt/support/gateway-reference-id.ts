export interface GatewayReferenceIdEntropy {
  readonly now: () => number;
  readonly random: () => number;
}

const systemEntropy: GatewayReferenceIdEntropy = {
  now: Date.now,
  random: Math.random,
};

export function gatewayReferenceId(
  prefix: string,
  entropy: GatewayReferenceIdEntropy = systemEntropy,
): string {
  return `${prefix}-${entropy.now().toString(36)}-${entropy.random().toString(36).slice(2, 7)}`;
}
