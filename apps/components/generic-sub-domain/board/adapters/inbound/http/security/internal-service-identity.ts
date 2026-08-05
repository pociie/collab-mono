import { createHash, timingSafeEqual } from 'node:crypto';

export const INTERNAL_SERVICE_TOKEN_HEADER = 'x-collab-internal-service-token';
export const INTERNAL_SERVICE_TOKEN_ENVIRONMENT_KEY = 'COLLAB_INTERNAL_SERVICE_TOKEN';

const MINIMUM_TOKEN_LENGTH = 32;
const MAXIMUM_TOKEN_LENGTH = 512;
const UNCONFIGURED_DIGEST_SOURCE = 'collab-internal-service-token-unconfigured';

export class InternalServiceIdentityVerifier {
  private readonly configured: boolean;
  private readonly expectedDigest: Buffer;

  constructor(configuredToken: string | undefined) {
    const configured = isBoundedToken(configuredToken);
    this.configured = configured;
    this.expectedDigest = digest(configured ? configuredToken : UNCONFIGURED_DIGEST_SOURCE);
  }

  matches(presentedToken: string | readonly string[] | undefined): boolean {
    const presentedIsBounded = isBoundedToken(presentedToken);
    const presentedDigest = digest(
      presentedIsBounded ? presentedToken : UNCONFIGURED_DIGEST_SOURCE,
    );
    const equal = timingSafeEqual(this.expectedDigest, presentedDigest);
    return this.configured && presentedIsBounded && equal;
  }
}

function isBoundedToken(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length >= MINIMUM_TOKEN_LENGTH &&
    value.length <= MAXIMUM_TOKEN_LENGTH
  );
}

function digest(value: string): Buffer {
  return createHash('sha256').update(value, 'utf8').digest();
}
