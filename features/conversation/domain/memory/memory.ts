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

export class ConversationMemory {
  private constructor(private readonly memory: Memory) {}

  static start(channelId: string): ConversationMemory {
    return new ConversationMemory({
      kind: 'sequential',
      channelId,
      turns: [],
    });
  }

  static fromSnapshot(memory: Memory): ConversationMemory {
    return new ConversationMemory(cloneMemory(memory));
  }

  turns(): ReadonlyArray<ConversationTurn> {
    return this.memory.turns.map(cloneTurn);
  }

  forkFor(childChannelId: string): ConversationMemory {
    return new ConversationMemory({
      kind: 'snapshot',
      channelId: childChannelId,
      inheritedFrom: this.memory.channelId,
      capturedAt: new Date(),
      turns: this.memory.turns.map(cloneTurn),
    });
  }

  restoreAs(childChannelId: string): ConversationMemory {
    if (this.memory.kind === 'snapshot') {
      return new ConversationMemory({
        ...this.memory,
        channelId: childChannelId,
        capturedAt: new Date(this.memory.capturedAt),
        turns: this.memory.turns.map(cloneTurn),
      });
    }
    return new ConversationMemory({
      ...this.memory,
      channelId: childChannelId,
      turns: this.memory.turns.map(cloneTurn),
    });
  }

  toSnapshot(): Memory {
    return cloneMemory(this.memory);
  }
}

export const createMemory = (channelId: string): SequentialMemory => ({
  ...ConversationMemory.start(channelId).toSnapshot(),
  kind: 'sequential',
});

/** AI 프레임워크에 전달할 직렬화 가능한 대화 이력 */
export const turnsOf = (memory: Memory): ReadonlyArray<ConversationTurn> =>
  ConversationMemory.fromSnapshot(memory).turns();

/** 채널이 분기될 때 현재 시점의 맥락을 자식 채널을 위해 복사함 */
export const forkContextFor = (
  memory: Memory,
  childChannelId: string,
): SnapshotMemory => ConversationMemory.fromSnapshot(memory)
  .forkFor(childChannelId)
  .toSnapshot() as SnapshotMemory;

/** 스냅샷에서 자식 채널 메모리를 복원함 */
export const restoredFrom = (
  childChannelId: string,
  snapshot: SnapshotMemory,
): SnapshotMemory => ConversationMemory.fromSnapshot(snapshot)
  .restoreAs(childChannelId)
  .toSnapshot() as SnapshotMemory;

function cloneMemory(memory: Memory): Memory {
  if (memory.kind === 'snapshot') {
    return {
      ...memory,
      capturedAt: new Date(memory.capturedAt),
      turns: memory.turns.map(cloneTurn),
    };
  }
  return {
    ...memory,
    turns: memory.turns.map(cloneTurn),
  };
}

function cloneTurn(turn: ConversationTurn): ConversationTurn {
  return {
    ...turn,
    recordedAt: new Date(turn.recordedAt),
  };
}
