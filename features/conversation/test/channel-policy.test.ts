import { describe, expect, it } from 'vitest';
import {
  policyOf, canAccept, openedChannel, isForkedChannel,
} from '../domain/channel/channel.js';
import {
  Channel,
} from '../domain/channel/index.js';

describe('policyOf', () => {
  it('realtime → none', () => {
    expect(policyOf('realtime')).toBe('none');
  });
  it('comment → none', () => {
    expect(policyOf('comment')).toBe('none');
  });
  it('sequential → block', () => {
    expect(policyOf('sequential')).toBe('block');
  });
  it('concurrent → fork', () => {
    expect(policyOf('concurrent')).toBe('fork');
  });
});

describe('openedChannel', () => {
  it('policy는 mode에서 자동 파생된다', () => {
    const ch = openedChannel('ch-1', 'sequential');
    expect(ch.policy).toBe('block');
    expect(ch.status).toBe('open');
    expect(ch.mode).toBe('sequential');
  });

  it('purpose와 workflowRef를 선택적으로 받는다', () => {
    const ch = openedChannel('ch-2', 'concurrent', {
      purpose: 'PRD 작성',
      workflowRef: 'wf-prd',
    });
    expect(ch.purpose).toBe('PRD 작성');
    expect(ch.workflowRef).toBe('wf-prd');
  });

  it('자식 채널은 parentChannelId를 가진다', () => {
    const child = openedChannel('ch-child', 'concurrent', {
      parentChannelId: 'ch-parent',
    });
    expect(child.parentChannelId).toBe('ch-parent');
  });
});

describe('canAccept', () => {
  it('open + block 정책 채널은 지시를 수락한다', () => {
    const ch = openedChannel('ch-1', 'sequential');
    expect(canAccept(ch)).toBe(true);
  });

  it('open + fork 정책 채널은 지시를 수락한다', () => {
    const ch = openedChannel('ch-2', 'concurrent');
    expect(canAccept(ch)).toBe(true);
  });

  it('none 정책 채널은 지시를 수락하지 않는다', () => {
    const ch = openedChannel('ch-3', 'realtime');
    expect(canAccept(ch)).toBe(false);
  });

  it('blocked 채널은 지시를 수락하지 않는다', () => {
    const ch = { ...openedChannel('ch-4', 'sequential'), status: 'blocked' as const };
    expect(canAccept(ch)).toBe(false);
  });

  it('closed 채널은 지시를 수락하지 않는다', () => {
    const ch = { ...openedChannel('ch-5', 'sequential'), status: 'closed' as const };
    expect(canAccept(ch)).toBe(false);
  });
});

describe('channel progress behavior', () => {
  it('sequential channels require the current reply before accepting the next instruction flow', () => {
    const channel = Channel.fromSnapshot(openedChannel('ch-1', 'sequential'));

    expect(channel.requiresReplyBeforeNextInstruction()).toBe(true);
    expect(channel.canProceedInParallel()).toBe(false);
  });

  it('concurrent channels can proceed through a parallel child channel', () => {
    const channel = Channel.fromSnapshot(openedChannel('ch-2', 'concurrent'));

    expect(channel.requiresReplyBeforeNextInstruction()).toBe(false);
    expect(channel.canProceedInParallel()).toBe(true);
  });
});

describe('isForkedChannel', () => {
  it('parentChannelId가 있으면 true', () => {
    const child = openedChannel('ch-c', 'concurrent', { parentChannelId: 'ch-p' });
    expect(isForkedChannel(child)).toBe(true);
  });

  it('parentChannelId가 없으면 false', () => {
    const ch = openedChannel('ch-1', 'concurrent');
    expect(isForkedChannel(ch)).toBe(false);
  });
});
