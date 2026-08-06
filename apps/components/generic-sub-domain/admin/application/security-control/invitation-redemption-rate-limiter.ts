export interface InvitationRedemptionRateLimit {
  consume(clientKey: string, at: Date): boolean;
}

export interface FixedWindowInvitationRedemptionRateLimiterOptions {
  readonly maximumAttempts: number;
  readonly windowMs: number;
  readonly maximumClients: number;
}

interface WindowState {
  count: number;
  startedAt: number;
  lastSeenAt: number;
}

export class FixedWindowInvitationRedemptionRateLimiter implements InvitationRedemptionRateLimit {
  private readonly clients = new Map<string, WindowState>();

  constructor(private readonly options: FixedWindowInvitationRedemptionRateLimiterOptions) {
    if (
      !Number.isSafeInteger(options.maximumAttempts) ||
      options.maximumAttempts < 1 ||
      !Number.isSafeInteger(options.windowMs) ||
      options.windowMs < 1 ||
      !Number.isSafeInteger(options.maximumClients) ||
      options.maximumClients < 1
    ) {
      throw new Error('Invitation redemption rate-limit configuration is invalid');
    }
  }

  consume(clientKey: string, at: Date): boolean {
    const atMs = at.getTime();
    if (!Number.isFinite(atMs) || !safeClientKey(clientKey)) return false;
    this.evictExpired(atMs);

    const current = this.clients.get(clientKey);
    if (!current || atMs - current.startedAt >= this.options.windowMs) {
      this.ensureCapacity();
      this.clients.set(clientKey, {
        count: 1,
        startedAt: atMs,
        lastSeenAt: atMs,
      });
      return true;
    }

    current.lastSeenAt = atMs;
    if (current.count >= this.options.maximumAttempts) return false;
    current.count += 1;
    return true;
  }

  private evictExpired(atMs: number): void {
    for (const [key, state] of this.clients) {
      if (atMs - state.startedAt >= this.options.windowMs) {
        this.clients.delete(key);
      }
    }
  }

  private ensureCapacity(): void {
    if (this.clients.size < this.options.maximumClients) return;
    let oldest: { key: string; lastSeenAt: number } | undefined;
    for (const [key, state] of this.clients) {
      if (!oldest || state.lastSeenAt < oldest.lastSeenAt) {
        oldest = { key, lastSeenAt: state.lastSeenAt };
      }
    }
    if (oldest) this.clients.delete(oldest.key);
  }
}

function safeClientKey(value: string): boolean {
  return value.length >= 1 && value.length <= 256 && !hasControlCharacter(value);
}

function hasControlCharacter(value: string): boolean {
  return [...value].some(character => {
    const code = character.charCodeAt(0);
    return code < 32 || code === 127;
  });
}
