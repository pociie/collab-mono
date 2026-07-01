import { describe, expect, it, vi } from 'vitest';
import { createHaltExecutionUseCase } from '../application/use-cases/halt-execution-use-case.js';
import {
  createSingleExecution,
} from '../domain/execution/execution.js';
import {
  instructionReceived,
} from '../domain/conversation/exchange.js';
import { openedChannel } from '../domain/channel/index.js';
import { createConversation } from '../domain/conversation/index.js';
import type {
  ChannelRepository, ConversationRepository, ExecutionRepository,
} from '../application/ports/outbound/repositories.js';
import type { InstructionProcessor } from '../application/ports/outbound/instruction-processor.js';
import type { Channel } from '../domain/channel/channel.js';
import type { Conversation } from '../domain/conversation/conversation.js';
import type { Execution } from '../domain/execution/execution.js';

// ─── Minimal in-memory repos ──────────────────────────────────────────────────

const makeChannelRepo = (ch: Channel): ChannelRepository => {
  let state = ch;
  return {
    save: vi.fn(),
    update(_id, patch) { state = { ...state, ...patch }; },
    findById(id) { return state.id === id ? state : undefined; },
    findForkedChannels: () => [],
  };
};

const makeConversationRepo = (conv: Conversation): ConversationRepository & { conv: () => Conversation } => {
  let state = conv;
  return {
    conv: () => state,
    save(conversation) { state = conversation; },
    findByChannel: () => state,
    addMessage(_channelId, message) {
      state = { ...state, messages: [...state.messages, message] };
    },
    substituteMessage(_channelId, messageId, replacement) {
      state = {
        ...state,
        messages: state.messages.map(m => m.id === messageId ? replacement : m),
      };
    },
    addExchange(_channelId, exchange) {
      state = { ...state, exchanges: [...state.exchanges, exchange] };
    },
    settleExchange(_channelId, exchangeId, patch) {
      state = {
        ...state,
        exchanges: state.exchanges.map(e => e.id === exchangeId ? { ...e, ...patch } : e),
      };
    },
  };
};

const makeExecutionRepo = (exec: Execution): ExecutionRepository => {
  let state = exec;
  return {
    save: vi.fn(),
    update(_id, patch) { state = { ...state, ...patch } as Execution; },
    findById: (id) => state.id === id ? state : undefined,
    findByChannel: () => [state],
  };
};

const makeProcessor = (): InstructionProcessor => ({
  conductSingle: vi.fn(),
  conductPlan:   vi.fn(),
  halt:          vi.fn(),
});

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('HaltExecutionUseCase', () => {
  const setup = () => {
    const channel = { ...openedChannel('ch-1', 'sequential'), status: 'blocked' as const };
    const instruction = {
      id: 'instr-1', content: '요청', authorId: 'user-1',
      context: {}, sentAt: new Date(),
    };
    const exchange = instructionReceived('ex-1', 'ch-1', instruction);
    const conv: Conversation = { channelId: 'ch-1', messages: [], exchanges: [exchange] };
    const execution = createSingleExecution('exec-1', 'ch-1', 'ex-1');

    const channelRepo = makeChannelRepo(channel);
    const convRepo = makeConversationRepo(conv);
    const execRepo = makeExecutionRepo(execution);
    const processor = makeProcessor();

    const useCase = createHaltExecutionUseCase(execRepo, channelRepo, convRepo, processor);

    return { channelRepo, convRepo, execRepo, processor, useCase };
  };

  it('processor.halt을 호출하고 실행을 halted 상태로 만든다', () => {
    const { processor, execRepo, useCase } = setup();
    useCase.conduct({ executionId: 'exec-1', requestedBy: 'user-1' });

    expect(processor.halt).toHaveBeenCalledWith('exec-1');
    expect(execRepo.findById('exec-1')?.status).toBe('halted');
  });

  it('연결된 Exchange를 cancelled 상태로 전환한다', () => {
    const { convRepo, useCase } = setup();
    useCase.conduct({ executionId: 'exec-1', requestedBy: 'user-1' });

    const settled = convRepo.conv().exchanges.find(e => e.id === 'ex-1');
    expect(settled?.status).toBe('cancelled');
  });

  it('채널을 open 상태로 복구한다', () => {
    const { channelRepo, useCase } = setup();
    useCase.conduct({ executionId: 'exec-1', requestedBy: 'user-1' });

    expect(channelRepo.findById('ch-1')?.status).toBe('open');
  });

  it('취소 알림 메시지를 채널에 게시한다', () => {
    const { convRepo, useCase } = setup();
    useCase.conduct({ executionId: 'exec-1', requestedBy: 'user-1' });

    const notices = convRepo.conv().messages.filter(m => m.kind === 'notice');
    expect(notices).toHaveLength(1);
    expect(notices[0].content).toContain('중단');
  });

  it('존재하지 않는 실행이면 에러를 던진다', () => {
    const { useCase } = setup();
    expect(() => useCase.conduct({ executionId: 'exec-unknown', requestedBy: 'user-1' }))
      .toThrow('Execution not found');
  });

  it('반환값에 settled exchange와 open channel이 포함된다', () => {
    const { useCase } = setup();
    const result = useCase.conduct({ executionId: 'exec-1', requestedBy: 'user-1' });

    expect(result.exchange.status).toBe('cancelled');
    expect(result.channel.status).toBe('open');
  });
});
