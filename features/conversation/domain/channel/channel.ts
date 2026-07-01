export type ChannelMode    = 'realtime' | 'comment' | 'sequential' | 'concurrent';
export type DispatchPolicy = 'none' | 'block' | 'fork';
export type ChannelStatus  = 'open' | 'blocked' | 'closed';

export type ChannelSnapshot = {
  id: string;
  mode: ChannelMode;
  policy: DispatchPolicy;
  status: ChannelStatus;
  purpose?: string;
  workflowRef?: string;
  parentChannelId?: string;
  openedAt: Date;
};

export type Channel = ChannelSnapshot;

export type OpenChannelOptions = {
  purpose?: string;
  workflowRef?: string;
  parentChannelId?: string;
};

export interface ConversationDispatch {
  readonly kind: DispatchPolicy;
  canAccept(status: ChannelStatus): boolean;
  isBlocking(): boolean;
  isForking(): boolean;
}

export type ChannelAcceptanceSnapshot = {
  readonly channelId: string;
  readonly status: ChannelStatus;
  readonly policy: DispatchPolicy;
  readonly accepted: boolean;
  readonly dispatch: 'none' | 'blocking' | 'forking';
};

export class ChannelAcceptance {
  private constructor(private readonly snapshot: ChannelAcceptanceSnapshot) {}

  static from(input: {
    readonly channelId: string;
    readonly status: ChannelStatus;
    readonly dispatch: ConversationDispatch;
  }): ChannelAcceptance {
    return new ChannelAcceptance({
      channelId: input.channelId,
      status: input.status,
      policy: input.dispatch.kind,
      accepted: input.dispatch.canAccept(input.status),
      dispatch: input.dispatch.isBlocking()
        ? 'blocking'
        : input.dispatch.isForking()
          ? 'forking'
          : 'none',
    });
  }

  accepted(): boolean {
    return this.snapshot.accepted;
  }

  requiresReplyBeforeNextInstruction(): boolean {
    return this.snapshot.dispatch === 'blocking';
  }

  canProceedInParallel(): boolean {
    return this.snapshot.dispatch === 'forking';
  }

  toSnapshot(): ChannelAcceptanceSnapshot {
    return { ...this.snapshot };
  }
}

class NoDispatch implements ConversationDispatch {
  readonly kind = 'none';

  canAccept(): boolean {
    return false;
  }

  isBlocking(): boolean {
    return false;
  }

  isForking(): boolean {
    return false;
  }
}

class BlockingDispatch implements ConversationDispatch {
  readonly kind = 'block';

  canAccept(status: ChannelStatus): boolean {
    return status === 'open';
  }

  isBlocking(): boolean {
    return true;
  }

  isForking(): boolean {
    return false;
  }
}

class ForkingDispatch implements ConversationDispatch {
  readonly kind = 'fork';

  canAccept(status: ChannelStatus): boolean {
    return status === 'open';
  }

  isBlocking(): boolean {
    return false;
  }

  isForking(): boolean {
    return true;
  }
}

const dispatches = {
  none: new NoDispatch(),
  block: new BlockingDispatch(),
  fork: new ForkingDispatch(),
} satisfies Record<DispatchPolicy, ConversationDispatch>;

const dispatchByMode = {
  realtime: dispatches.none,
  comment: dispatches.none,
  sequential: dispatches.block,
  concurrent: dispatches.fork,
} satisfies Record<ChannelMode, ConversationDispatch>;

export class ConversationChannel {
  private constructor(private readonly snapshot: ChannelSnapshot) {}

  static open(
    id: string,
    mode: ChannelMode,
    options?: OpenChannelOptions,
  ): ConversationChannel {
    return new ConversationChannel({
      id,
      mode,
      policy: ConversationChannel.policyFor(mode),
      status: 'open',
      purpose:         options?.purpose,
      workflowRef:     options?.workflowRef,
      parentChannelId: options?.parentChannelId,
      openedAt: new Date(),
    });
  }

  static fromSnapshot(snapshot: ChannelSnapshot): ConversationChannel {
    return new ConversationChannel({
      ...snapshot,
      openedAt: new Date(snapshot.openedAt),
    });
  }

  static policyFor(mode: ChannelMode): DispatchPolicy {
    return dispatchByMode[mode].kind;
  }

  get id(): string { return this.snapshot.id; }
  get mode(): ChannelMode { return this.snapshot.mode; }
  get policy(): DispatchPolicy { return this.snapshot.policy; }
  get status(): ChannelStatus { return this.snapshot.status; }
  get purpose(): string | undefined { return this.snapshot.purpose; }
  get workflowRef(): string | undefined { return this.snapshot.workflowRef; }
  get parentChannelId(): string | undefined { return this.snapshot.parentChannelId; }
  get openedAt(): Date { return new Date(this.snapshot.openedAt); }

  dispatch(): ConversationDispatch {
    return dispatches[this.snapshot.policy];
  }

  acceptanceForInstruction(): ChannelAcceptance {
    return ChannelAcceptance.from({
      channelId: this.snapshot.id,
      status: this.snapshot.status,
      dispatch: this.dispatch(),
    });
  }

  canAcceptInstruction(): boolean {
    return this.acceptanceForInstruction().accepted();
  }

  requiresReplyBeforeNextInstruction(): boolean {
    return this.acceptanceForInstruction().requiresReplyBeforeNextInstruction();
  }

  canProceedInParallel(): boolean {
    return this.acceptanceForInstruction().canProceedInParallel();
  }

  isForked(): boolean {
    return this.snapshot.parentChannelId !== undefined;
  }

  /**
   * @deprecated Use `requiresReplyBeforeNextInstruction` for new code.
   */
  dispatchesByBlocking(): boolean {
    return this.requiresReplyBeforeNextInstruction();
  }

  /**
   * @deprecated Use `canProceedInParallel` for new code.
   */
  dispatchesByForking(): boolean {
    return this.canProceedInParallel();
  }

  block(): ConversationChannel {
    return this.withStatus('blocked');
  }

  reopen(): ConversationChannel {
    return this.withStatus('open');
  }

  close(): ConversationChannel {
    return this.withStatus('closed');
  }

  toSnapshot(): ChannelSnapshot {
    return {
      ...this.snapshot,
      openedAt: new Date(this.snapshot.openedAt),
    };
  }

  private withStatus(status: ChannelStatus): ConversationChannel {
    return new ConversationChannel({
      ...this.snapshot,
      status,
      openedAt: new Date(this.snapshot.openedAt),
    });
  }
}

export const Channel = ConversationChannel;

/**
 * @deprecated Use `Channel` for new code. This alias is kept only for older
 * imports while the conversation module migrates away from DDD component names.
 */
export const ChannelAggregate = ConversationChannel;

export const policyOf = (mode: ChannelMode): DispatchPolicy => {
  return Channel.policyFor(mode);
};

export const openedChannel = (
  id: string,
  mode: ChannelMode,
  options?: OpenChannelOptions,
): Channel => Channel.open(id, mode, options).toSnapshot();

/**
 * @deprecated Use `Channel.fromSnapshot(channel).acceptanceForInstruction()` for
 * domain collaboration. Kept for snapshot compatibility.
 */
export const canAccept = (channel: Channel): boolean =>
  Channel.fromSnapshot(channel).canAcceptInstruction();

/**
 * @deprecated Use `Channel.fromSnapshot(channel).isForked()` for domain
 * collaboration. Kept for snapshot compatibility.
 */
export const isForkedChannel = (channel: Channel): boolean =>
  Channel.fromSnapshot(channel).isForked();
