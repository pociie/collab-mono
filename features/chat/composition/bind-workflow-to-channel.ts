import type { Channel } from '../domain/index.js';
import type { WorkflowDefinition } from '../domain/index.js';

export type WorkflowChannelBinding = {
  channel: Channel;
  workflow: WorkflowDefinition;
};

/**
 * concurrent 채널과 WorkflowDefinition을 묶어 실행 준비 상태로 만든다.
 * 불변식: channel.mode === 'concurrent' (fork 정책 채널만 워크플로우를 가질 수 있다)
 */
export const bindWorkflowToChannel = (
  channel: Channel,
  workflow: WorkflowDefinition,
): WorkflowChannelBinding => {
  if (channel.mode !== 'concurrent') {
    throw new Error(
      `WorkflowBinding requires a concurrent channel, got '${channel.mode}'`,
    );
  }
  return { channel, workflow };
};
