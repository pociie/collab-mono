export type ConversationTurn = {
  role: 'participant' | 'assistant';
  content: string;
  exchangeId: string;
  recordedAt: Date;
};

export type SequentialMemory = {
  kind: 'sequential';
  channelId: string;
  turns: ConversationTurn[];
};

export type SnapshotMemory = {
  kind: 'snapshot';
  channelId: string;
  inheritedFrom: string;
  capturedAt: Date;
  turns: ConversationTurn[];
};

export type Memory = SequentialMemory | SnapshotMemory;

export const createMemory = (channelId: string): SequentialMemory => ({
  kind: 'sequential',
  channelId,
  turns: [],
});

/** AI 프레임워크에 전달할 직렬화 가능한 대화 이력 */
export const turnsOf = (memory: Memory): ReadonlyArray<ConversationTurn> =>
  memory.turns;

/** 채널이 분기될 때 현재 시점의 맥락을 자식 채널을 위해 복사함 */
export const forkContextFor = (
  memory: Memory,
  childChannelId: string,
): SnapshotMemory => ({
  kind: 'snapshot',
  channelId: childChannelId,
  inheritedFrom: memory.channelId,
  capturedAt: new Date(),
  turns: [...memory.turns],
});

/** 스냅샷에서 자식 채널 메모리를 복원함 */
export const restoredFrom = (
  childChannelId: string,
  snapshot: SnapshotMemory,
): SnapshotMemory => ({
  ...snapshot,
  channelId: childChannelId,
});
