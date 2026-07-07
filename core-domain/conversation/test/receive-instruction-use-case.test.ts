import { describe, expect, it, vi } from 'vitest';
import { createReceiveInstructionUseCase } from '../application/use-cases/receive-instruction-use-case.js';
import { openedChannel } from '../domain/channel/index.js';
import { createConversation } from '../domain/conversation/index.js';
import { createMemory } from '../domain/memory/index.js';
import type {
  ChannelRepository, ConversationRepository,
  MemoryRepository, ExecutionRepository,
} from '../application/ports/outbound/repositories.js';
import type { InstructionProcessor } from '../application/ports/outbound/instruction-processor.js';
import type { WorkflowRegistry } from '../application/ports/outbound/workflow-registry.js';
import type { Channel } from '../domain/channel/channel.js';
import type { Conversation } from '../domain/conversation/conversation.js';
import type { Execution } from '../domain/execution/execution.js';
import type { Memory } from '../domain/memory/memory.js';

// ─── In-memory repositories ───────────────────────────────────────────────────

const makeChannelRepo = (initial: Channel): ChannelRepository => {
  const channels = new Map<string, Channel>([[initial.id, initial]]);
  return {
    save(ch) { channels.set(ch.id, ch); },
    update(id, patch) {
      const current = channels.get(id);
      if (current) channels.set(id, { ...current, ...patch });
    },
    findById(id) { return channels.get(id); },
    findForkedChannels(parentId) {
      return [...channels.values()].filter(c => c.parentChannelId === parentId);
    },
  };
};

const makeConversationRepo = (): ConversationRepository & { conversations: Map<string, Conversation> } => {
  const conversations = new Map<string, Conversation>();
  return {
    conversations,
    save(conv) { conversations.set(conv.channelId, conv); },
    findByChannel(id) {
      return conversations.get(id) ?? { channelId: id, messages: [], exchanges: [] };
    },
    addMessage(channelId, message) {
      const conv = conversations.get(channelId) ?? { channelId, messages: [], exchanges: [] };
      conversations.set(channelId, { ...conv, messages: [...conv.messages, message] });
    },
    substituteMessage(channelId, messageId, replacement) {
      const conv = conversations.get(channelId);
      if (!conv) return;
      conversations.set(channelId, {
        ...conv,
        messages: conv.messages.map(m => m.id === messageId ? replacement : m),
      });
    },
    addExchange(channelId, exchange) {
      const conv = conversations.get(channelId) ?? { channelId, messages: [], exchanges: [] };
      conversations.set(channelId, { ...conv, exchanges: [...conv.exchanges, exchange] });
    },
    settleExchange(channelId, exchangeId, patch) {
      const conv = conversations.get(channelId);
      if (!conv) return;
      conversations.set(channelId, {
        ...conv,
        exchanges: conv.exchanges.map(e => e.id === exchangeId ? { ...e, ...patch } : e),
      });
    },
  };
};

const makeMemoryRepo = (): MemoryRepository & { memories: Map<string, Memory> } => {
  const memories = new Map<string, Memory>();
  return {
    memories,
    save(mem) { memories.set(mem.channelId, mem); },
    findByChannel(id) { return memories.get(id) ?? createMemory(id); },
    recordTurn(channelId, turn) {
      const mem = memories.get(channelId) ?? createMemory(channelId);
      memories.set(channelId, { ...mem, turns: [...mem.turns, turn] });
    },
  };
};

const makeExecutionRepo = (): ExecutionRepository & { store: Map<string, Execution> } => {
  const store = new Map<string, Execution>();
  return {
    store,
    save(exec) { store.set(exec.id, exec); },
    update(id, patch) {
      const e = store.get(id);
      if (e) store.set(id, { ...e, ...patch } as Execution);
    },
    findById(id) { return store.get(id); },
    findByChannel(channelId) {
      return [...store.values()].filter(e => e.channelId === channelId);
    },
  };
};

const makeNoopProcessor = (): InstructionProcessor => ({
  conductSingle: vi.fn(),
  conductPlan:   vi.fn(),
  halt:          vi.fn(),
});

const makeNoopRegistry = (): WorkflowRegistry => ({
  findDefinition: () => undefined,
});

const makeIds = () => ({
  exchangeId:     'ex-1',
  executionId:    'exec-1',
  childChannelId: 'ch-child-1',
});

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('ReceiveInstructionUseCase — block policy (sequential)', () => {
  it('채널을 blocked로 전환하고 instruction + thinking 메시지를 기록한다', () => {
    const channel = openedChannel('ch-1', 'sequential', { purpose: 'AI 비서' });
    const channelRepo = makeChannelRepo(channel);
    const convRepo = makeConversationRepo();
    const memRepo = makeMemoryRepo();
    const execRepo = makeExecutionRepo();
    const processor = makeNoopProcessor();

    convRepo.save(createConversation('ch-1'));
    memRepo.save(createMemory('ch-1'));

    const useCase = createReceiveInstructionUseCase(
      channelRepo, convRepo, memRepo, execRepo, processor, makeNoopRegistry(),
    );

    const result = useCase.conduct({
      channelId: 'ch-1', content: '에러 케이스 정리해줘', authorId: 'user-1',
      ids: makeIds(),
    });

    expect(result.outcome).toBe('accepted');
    expect(result.exchangeId).toBe('ex-1');
    expect(result.executionId).toBe('exec-1');

    const channel2 = channelRepo.findById('ch-1');
    expect(channel2?.status).toBe('blocked');

    const conv = convRepo.findByChannel('ch-1');
    expect(conv.messages.some(m => m.kind === 'instruction')).toBe(true);
    expect(conv.messages.some(m => m.kind === 'thinking')).toBe(true);
    expect(conv.exchanges).toHaveLength(1);

    expect(execRepo.findById('exec-1')?.kind).toBe('single');
    expect(processor.conductSingle).toHaveBeenCalledOnce();
  });

  it('채널을 찾지 못하면 에러를 던진다', () => {
    const channel = openedChannel('ch-1', 'sequential');
    const useCase = createReceiveInstructionUseCase(
      makeChannelRepo(channel),
      makeConversationRepo(),
      makeMemoryRepo(),
      makeExecutionRepo(),
      makeNoopProcessor(),
      makeNoopRegistry(),
    );
    expect(() => useCase.conduct({
      channelId: 'ch-unknown', content: '지시', authorId: 'user-1', ids: makeIds(),
    })).toThrow('Channel not found');
  });

  it('blocked 채널에 지시를 보내면 ChannelNotAcceptingError를 던진다', () => {
    const blockedChannel = { ...openedChannel('ch-1', 'sequential'), status: 'blocked' as const };
    const useCase = createReceiveInstructionUseCase(
      makeChannelRepo(blockedChannel),
      makeConversationRepo(),
      makeMemoryRepo(),
      makeExecutionRepo(),
      makeNoopProcessor(),
      makeNoopRegistry(),
    );
    expect(() => useCase.conduct({
      channelId: 'ch-1', content: '중복 지시', authorId: 'user-1', ids: makeIds(),
    })).toThrow('ChannelNotAcceptingError');
  });
});

describe('ReceiveInstructionUseCase — fork policy (concurrent)', () => {
  it('자식 채널을 생성하고 PlanExecution을 시작한다', () => {
    const parent = openedChannel('ch-parent', 'concurrent', { workflowRef: 'wf-prd' });
    const channelRepo = makeChannelRepo(parent);
    const convRepo = makeConversationRepo();
    const memRepo = makeMemoryRepo();
    const execRepo = makeExecutionRepo();
    const processor = makeNoopProcessor();

    convRepo.save(createConversation('ch-parent'));
    memRepo.save(createMemory('ch-parent'));

    const useCase = createReceiveInstructionUseCase(
      channelRepo, convRepo, memRepo, execRepo, processor, makeNoopRegistry(),
    );

    const result = useCase.conduct({
      channelId: 'ch-parent',
      content: 'PRD 작성해줘',
      authorId: 'user-1',
      ids: makeIds(),
    });

    expect(result.outcome).toBe('forked');
    if (result.outcome !== 'forked') return;

    expect(result.parentChannelId).toBe('ch-parent');
    expect(result.childChannelId).toBe('ch-child-1');

    const child = channelRepo.findById('ch-child-1');
    expect(child?.parentChannelId).toBe('ch-parent');
    expect(child?.mode).toBe('concurrent');

    const exec = execRepo.findById('exec-1');
    expect(exec?.kind).toBe('plan');

    // 부모 채널은 open 상태를 유지한다
    expect(channelRepo.findById('ch-parent')?.status).toBe('open');

    expect(processor.conductPlan).toHaveBeenCalledOnce();
  });
});
