import { describe, expect, it } from 'vitest';
import {
  canAccept,
  isForkedChannel,
  openedChannel,
  policyOf,
} from '../domain/channel/index.js';
import { Channel } from '../domain/channel/channel.js';

describe('Channel', () => {
  it('opens a channel with the dispatch policy for its mode', () => {
    const channel = Channel.open('ch-1', 'sequential', {
      purpose: 'AI assistant',
      workflowRef: 'wf-1',
    });

    expect(channel.id).toBe('ch-1');
    expect(channel.mode).toBe('sequential');
    expect(channel.policy).toBe('block');
    expect(channel.status).toBe('open');
    expect(channel.purpose).toBe('AI assistant');
    expect(channel.workflowRef).toBe('wf-1');
    expect(channel.canAcceptInstruction()).toBe(true);
    expect(channel.dispatch().kind).toBe('block');
    expect(channel.requiresReplyBeforeNextInstruction()).toBe(true);
    expect(channel.canProceedInParallel()).toBe(false);

    const acceptance = channel.acceptanceForInstruction();

    expect(acceptance.accepted()).toBe(true);
    expect(acceptance.requiresReplyBeforeNextInstruction()).toBe(true);
    expect(acceptance.canProceedInParallel()).toBe(false);
    expect(acceptance.toSnapshot()).toEqual({
      channelId: 'ch-1',
      status: 'open',
      policy: 'block',
      accepted: true,
      dispatch: 'blocking',
    });
  });

  it('keeps dispatch policy mapping behind the aggregate compatibility function', () => {
    expect(policyOf('realtime')).toBe('none');
    expect(policyOf('comment')).toBe('none');
    expect(policyOf('sequential')).toBe('block');
    expect(policyOf('concurrent')).toBe('fork');
  });

  it('changes status through immutable aggregate methods', () => {
    const open = Channel.open('ch-1', 'sequential');
    const blocked = open.block();
    const reopened = blocked.reopen();
    const closed = reopened.close();

    expect(open.status).toBe('open');
    expect(blocked.status).toBe('blocked');
    expect(blocked.canAcceptInstruction()).toBe(false);
    expect(blocked.acceptanceForInstruction().accepted()).toBe(false);
    expect(reopened.status).toBe('open');
    expect(closed.status).toBe('closed');
  });

  it('round-trips through snapshots for repository and API boundaries', () => {
    const snapshot = openedChannel('ch-child', 'concurrent', {
      parentChannelId: 'ch-parent',
    });
    const channel = Channel.fromSnapshot(snapshot);
    const restored = channel.toSnapshot();

    expect(channel.isForked()).toBe(true);
    expect(channel.dispatch().kind).toBe('fork');
    expect(channel.canProceedInParallel()).toBe(true);
    expect(isForkedChannel(restored)).toBe(true);
    expect(canAccept(restored)).toBe(true);
    expect(restored).toEqual(expect.objectContaining({
      id: 'ch-child',
      mode: 'concurrent',
      policy: 'fork',
      parentChannelId: 'ch-parent',
    }));
    expect(restored.openedAt).not.toBe(snapshot.openedAt);
  });
});
