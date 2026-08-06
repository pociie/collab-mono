import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import type {
  InvitationCodeSecurity,
  IssuedInvitationCode,
  ProtectedInvitationCode,
} from '../../../application/ports/outbound/invitation-code-security.js';

const CODE_PREFIX = 'tiv1';
const SELECTOR_BYTES = 12;
const SECRET_BYTES = 32;
const REDEMPTION_ID_BYTES = 18;
const SHA_256_BYTES = 32;
const CODE_PATTERN = /^tiv1_([A-Za-z0-9_-]{16})_[A-Za-z0-9_-]{43}$/;

type RandomBytes = (size: number) => Uint8Array;
type TimingSafeComparator = (left: Uint8Array, right: Uint8Array) => boolean;

export interface NodeInvitationCodeSecurityOptions {
  readonly keyId: string;
  readonly pepper: Uint8Array;
  readonly randomBytes?: RandomBytes;
  readonly timingSafeCompare?: TimingSafeComparator;
}

export class NodeInvitationCodeSecurityAdapter implements InvitationCodeSecurity {
  private readonly keyId: string;
  private readonly pepper: Uint8Array;
  private readonly random: RandomBytes;
  private readonly compare: TimingSafeComparator;

  constructor(options: NodeInvitationCodeSecurityOptions) {
    if (!options.keyId || options.pepper.byteLength < SHA_256_BYTES) {
      throw new Error('Invitation code security configuration is invalid');
    }
    this.keyId = options.keyId;
    this.pepper = Uint8Array.from(options.pepper);
    this.random = options.randomBytes ?? randomBytes;
    this.compare =
      options.timingSafeCompare ??
      ((left, right) => timingSafeEqual(Buffer.from(left), Buffer.from(right)));
  }

  async issueCode(): Promise<IssuedInvitationCode> {
    const selector = encode(this.random(SELECTOR_BYTES));
    const secret = encode(this.random(SECRET_BYTES));
    const code = `${CODE_PREFIX}_${selector}_${secret}`;
    return {
      code,
      protectedCode: {
        codePrefix: `${CODE_PREFIX}_${selector}`,
        digest: encode(this.digest(code)),
        digestAlgorithm: 'hmac-sha256',
        keyId: this.keyId,
      },
    };
  }

  async issueRedemptionId(): Promise<string> {
    return `red_${encode(this.random(REDEMPTION_ID_BYTES))}`;
  }

  readCodePrefix(candidate: string): string | undefined {
    const match = CODE_PATTERN.exec(candidate);
    return match?.[1] ? `${CODE_PREFIX}_${match[1]}` : undefined;
  }

  async matches(
    candidate: string,
    protectedCode: ProtectedInvitationCode | undefined,
  ): Promise<boolean> {
    const candidateDigest = this.digest(candidate);
    const decoded = decodeDigest(protectedCode?.digest);
    const storedDigest =
      decoded.validLength && protectedCode ? decoded.value : new Uint8Array(SHA_256_BYTES);
    const equal = this.compare(candidateDigest, storedDigest);

    return (
      equal &&
      decoded.validLength &&
      protectedCode?.digestAlgorithm === 'hmac-sha256' &&
      protectedCode.keyId === this.keyId
    );
  }

  private digest(candidate: string): Uint8Array {
    return createHmac('sha256', this.pepper).update(candidate, 'utf8').digest();
  }
}

function encode(value: Uint8Array): string {
  return Buffer.from(value).toString('base64url');
}

function decodeDigest(value: string | undefined): {
  readonly value: Uint8Array;
  readonly validLength: boolean;
} {
  if (!value) {
    return { value: new Uint8Array(SHA_256_BYTES), validLength: false };
  }
  try {
    const decoded = Buffer.from(value, 'base64url');
    if (decoded.byteLength === SHA_256_BYTES) {
      return { value: decoded, validLength: true };
    }
  } catch {
    // Normalize malformed stored state to the fixed-size dummy comparison.
  }
  return { value: new Uint8Array(SHA_256_BYTES), validLength: false };
}
