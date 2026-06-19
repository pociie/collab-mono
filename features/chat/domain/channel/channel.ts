export type ChannelMode    = 'realtime' | 'comment' | 'sequential' | 'concurrent';
export type DispatchPolicy = 'none' | 'block' | 'fork';
export type ChannelStatus  = 'open' | 'blocked' | 'closed';

export type Channel = {
  id: string;
  mode: ChannelMode;
  policy: DispatchPolicy;
  status: ChannelStatus;
  purpose?: string;
  workflowRef?: string;
  parentChannelId?: string;
  openedAt: Date;
};

export const policyOf = (mode: ChannelMode): DispatchPolicy => {
  const map: Record<ChannelMode, DispatchPolicy> = {
    realtime: 'none',
    comment:  'none',
    sequential: 'block',
    concurrent: 'fork',
  };
  return map[mode];
};

export const openedChannel = (
  id: string,
  mode: ChannelMode,
  options?: { purpose?: string; workflowRef?: string; parentChannelId?: string },
): Channel => ({
  id,
  mode,
  policy: policyOf(mode),
  status: 'open',
  purpose:         options?.purpose,
  workflowRef:     options?.workflowRef,
  parentChannelId: options?.parentChannelId,
  openedAt: new Date(),
});

export const canAccept = (channel: Channel): boolean =>
  channel.policy !== 'none' && channel.status === 'open';

export const isForkedChannel = (channel: Channel): boolean =>
  channel.parentChannelId !== undefined;
