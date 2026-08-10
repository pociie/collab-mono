import { createHash } from 'node:crypto';
import type {
  RecoveryPlanningIdentity,
  RecoveryPlanningIdentityInput,
  RecoveryPlanningIdentityProvider,
} from '../../../application/ports/outbound/recovery-planning-identity-provider.js';

function canonicalize(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value
      .map(canonicalize)
      .sort((left, right) => JSON.stringify(left).localeCompare(JSON.stringify(right)));
  }
  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value)
        .filter(([, entry]) => entry !== undefined)
        .sort(([left], [right]) => left.localeCompare(right))
        .map(([key, entry]) => [key, canonicalize(entry)]),
    );
  }
  return value;
}

export class Sha256RecoveryPlanningIdentityProvider implements RecoveryPlanningIdentityProvider {
  createIdentity(input: RecoveryPlanningIdentityInput): RecoveryPlanningIdentity {
    const requestDigest = createHash('sha256')
      .update(JSON.stringify(canonicalize(input)), 'utf8')
      .digest('hex');
    return {
      planId: `recovery-plan:${requestDigest}`,
      requestDigest,
    };
  }
}
