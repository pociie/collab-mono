import {
  ConversationReplyDelivery,
  InstructionExchange,
  Message,
  Session,
  type Message as MessageSnapshot,
} from '../../domain/conversation/index.js';
import {
  createSingleExecution,
  type SingleExecution,
  ExecutionPlanConversation,
  Plan,
  type PlanExecution,
  stepConcludedFromExecution,
  ExecutionEventRecord,
  type ExecutionEvent,
} from '../../domain/execution/index.js';
import {
  ConversationMemory,
  type Memory,
} from '../../domain/memory/index.js';
import { Channel } from '../../domain/channel/index.js';
import type {
  Exchange,
  Instruction,
} from '../../domain/conversation/index.js';
import type {
  WorkflowDefinition,
} from '../../domain/workflow/index.js';
import type { ReceiveInstruction, InstructionOutcome } from '../ports/inbound/receive-instruction.js';
import type {
  ChannelRepository, ConversationRepository,
  MemoryRepository, ExecutionRepository,
} from '../ports/outbound/repositories.js';
import type { InstructionProcessor } from '../ports/outbound/instruction-processor.js';
import type { WorkflowRegistry } from '../ports/outbound/workflow-registry.js';

export const createReceiveInstructionUseCase = (
  channelRepo: ChannelRepository,
  conversationRepo: ConversationRepository,
  memoryRepo: MemoryRepository,
  executionRepo: ExecutionRepository,
  processor: InstructionProcessor,
  registry: WorkflowRegistry,
): ReceiveInstruction => {
  const repositories = { channelRepo, conversationRepo, memoryRepo, executionRepo };
  const recorder = new InstructionProcessorEventRecorder(repositories);
  const blockingFlow = new BlockingInstructionFlow(repositories, processor, recorder);
  const forkingFlow = new ForkingInstructionFlow(repositories, processor, registry, recorder);

  return {
    conduct(command) {
      const channel = channelRepo.findById(command.channelId);
      if (!channel) throw new Error(`Channel not found: ${command.channelId}`);
      const activeChannel = Channel.fromSnapshot(channel);
      const channelAcceptance = activeChannel.acceptanceForInstruction();

      if (!channelAcceptance.accepted()) {
        throw new Error('ChannelNotAcceptingError');
      }

      const instruction = instructionFor(command, activeChannel);

      if (channelAcceptance.requiresReplyBeforeNextInstruction()) {
        return blockingFlow.conduct(command, activeChannel, instruction);
      }

      if (channelAcceptance.canProceedInParallel()) {
        return forkingFlow.conduct(command, activeChannel, instruction);
      }

      throw new Error('UnsupportedChannelDispatchError');
    },
  };
};

type ReceiveInstructionCommand = Parameters<ReceiveInstruction['conduct']>[0];
type InstructionIds = ReceiveInstructionCommand['ids'];
type ActiveChannel = ReturnType<typeof Channel.fromSnapshot>;
type WorkflowRecipe = WorkflowDefinition | undefined;

type InstructionRepositories = {
  channelRepo: ChannelRepository;
  conversationRepo: ConversationRepository;
  memoryRepo: MemoryRepository;
  executionRepo: ExecutionRepository;
};

const instructionFor = (
  command: ReceiveInstructionCommand,
  activeChannel: ActiveChannel,
): Instruction => ({
  id: `${command.ids.exchangeId}-instr`,
  content: command.content,
  authorId: command.authorId,
  context: { workflowRef: activeChannel.workflowRef },
  sentAt: new Date(),
});

export class BlockingInstructionFlow {
  constructor(
    private readonly repositories: InstructionRepositories,
    private readonly processor: InstructionProcessor,
    private readonly eventRecorder: InstructionProcessorEventRecorder,
  ) {}

  conduct(
    command: ReceiveInstructionCommand,
    activeChannel: ActiveChannel,
    instruction: Instruction,
  ): InstructionOutcome {
    const accepted = recordAcceptedInstruction({
      channelId: command.channelId,
      content: command.content,
      authorId: command.authorId,
      ids: command.ids,
      instruction,
      ...this.repositories,
    });

    this.processor.conductSingle(accepted.execution, accepted.memory, (event) => {
      this.eventRecorder.recordSingle(event, {
        channelId: command.channelId,
        content: command.content,
        accepted,
      });
    });

    return {
      outcome: 'accepted',
      channelId: activeChannel.id,
      exchangeId: accepted.exchange.id,
      executionId: accepted.execution.id,
    };
  }
}

export class ForkingInstructionFlow {
  constructor(
    private readonly repositories: InstructionRepositories,
    private readonly processor: InstructionProcessor,
    private readonly registry: WorkflowRegistry,
    private readonly eventRecorder: InstructionProcessorEventRecorder,
  ) {}

  conduct(
    command: ReceiveInstructionCommand,
    activeChannel: ActiveChannel,
    instruction: Instruction,
  ): InstructionOutcome {
    const forked = openForkedInstruction({
      parentChannelId: command.channelId,
      activeChannel,
      ids: command.ids,
      instruction,
      registry: this.registry,
      ...this.repositories,
    });

    this.processor.conductPlan(forked.execution, forked.recipe, forked.memory, (event) => {
      this.eventRecorder.recordPlan(event, { forked });
    });

    return {
      outcome: 'forked',
      parentChannelId: command.channelId,
      childChannelId: forked.childChannelId,
      exchangeId: forked.exchange.id,
      executionId: forked.execution.id,
    };
  }
}

type AcceptedInstruction = {
  exchange: Exchange;
  thinking: MessageSnapshot;
  execution: SingleExecution;
  memory: Memory;
};

export class InstructionProcessorEventRecorder {
  constructor(private readonly repositories: InstructionRepositories) {}

  recordSingle(event: ExecutionEvent, context: {
    readonly channelId: string;
    readonly content: string;
    readonly accepted: AcceptedInstruction;
  }): void {
    ExecutionEventRecord.from(event).handle({
      replyDelivered: (delivered) => {
        recordSingleReply({
          channelId: context.channelId,
          content: context.content,
          exchange: context.accepted.exchange,
          thinking: context.accepted.thinking,
          reply: delivered.exchange.reply!,
          channelRepo: this.repositories.channelRepo,
          conversationRepo: this.repositories.conversationRepo,
          memoryRepo: this.repositories.memoryRepo,
        });
      },
      instructionWithdrawn: () => {
        this.repositories.channelRepo.update(context.channelId, { status: 'open' });
      },
    });
  }

  recordPlan(event: ExecutionEvent, context: { readonly forked: ForkedInstruction }): void {
    ExecutionEventRecord.from(event).handle({
      planProposed: (proposed) => {
        recordProposedPlan({
          childChannelId: context.forked.childChannelId,
          exchange: context.forked.exchange,
          execution: context.forked.execution,
          plan: proposed.plan,
          executionRepo: this.repositories.executionRepo,
          conversationRepo: this.repositories.conversationRepo,
        });
      },
      coordinationRequested: (requested) => {
        recordRequestedCoordination({
          childChannelId: context.forked.childChannelId,
          exchange: context.forked.exchange,
          execution: context.forked.execution,
          adjustmentId: requested.adjustment.id,
          stepId: requested.adjustment.stepId,
          executionRepo: this.repositories.executionRepo,
          conversationRepo: this.repositories.conversationRepo,
        });
      },
      stepConcluded: (concluded) => {
        recordConcludedPlanStep({
          executionId: context.forked.execution.id,
          stepId: concluded.stepId,
          executionRepo: this.repositories.executionRepo,
        });
      },
    });
  }
}

const recordAcceptedInstruction = (input: {
  channelId: string;
  content: string;
  authorId: string;
  ids: InstructionIds;
  instruction: Instruction;
} & InstructionRepositories): AcceptedInstruction => {
  const {
    channelId,
    content,
    authorId,
    ids,
    instruction,
    channelRepo,
    conversationRepo,
    memoryRepo,
    executionRepo,
  } = input;
  const exchange = InstructionExchange.receive(ids.exchangeId, channelId, instruction).toSnapshot();
  channelRepo.update(channelId, { status: 'blocked' });
  const instructionMessage = Message.instruction(
    ids.exchangeId + '-msg', channelId, authorId, content, ids.exchangeId,
  );
  const thinking = Message.thinking(ids.exchangeId + '-think', channelId, ids.exchangeId);
  const conversation = conversationRepo.findByChannel(channelId);
  conversationRepo.save(Session.fromSnapshot(conversation)
    .recordExchange(exchange)
    .recordMessage(instructionMessage)
    .recordMessage(thinking)
    .toSnapshot());

  const execution = createSingleExecution(ids.executionId, channelId, ids.exchangeId);
  executionRepo.save(execution);
  const memory = memoryRepo.findByChannel(channelId);

  return { exchange, thinking, execution, memory };
};

const recordSingleReply = (input: {
  channelId: string;
  content: string;
  exchange: Exchange;
  thinking: MessageSnapshot;
  reply: NonNullable<Exchange['reply']>;
  channelRepo: ChannelRepository;
  conversationRepo: ConversationRepository;
  memoryRepo: MemoryRepository;
}): void => {
  const {
    channelId,
    content,
    exchange,
    thinking,
    reply,
    channelRepo,
    conversationRepo,
    memoryRepo,
  } = input;
  const currentConversation = conversationRepo.findByChannel(channelId);
  const delivery = ConversationReplyDelivery.from({
    conversation: currentConversation,
    exchange,
    thinking,
    reply,
  }).deliver();
  conversationRepo.save(delivery.conversation);
  memoryRepo.recordTurn(channelId, {
    role: 'participant', content, exchangeId: exchange.id, recordedAt: new Date(),
  });
  memoryRepo.recordTurn(channelId, {
    role: 'assistant', content: delivery.exchange.reply!.content,
    exchangeId: exchange.id, recordedAt: new Date(),
  });
  channelRepo.update(channelId, { status: 'open' });
};

type ForkedInstruction = {
  childChannelId: string;
  exchange: Exchange;
  execution: PlanExecution;
  memory: Memory;
  recipe: WorkflowRecipe;
};

const openForkedInstruction = (input: {
  parentChannelId: string;
  activeChannel: ActiveChannel;
  ids: InstructionIds;
  instruction: Instruction;
  registry: WorkflowRegistry;
} & InstructionRepositories): ForkedInstruction => {
  const {
    parentChannelId,
    activeChannel,
    ids,
    instruction,
    channelRepo,
    conversationRepo,
    memoryRepo,
    executionRepo,
    registry,
  } = input;
  const childChannelId = ids.childChannelId!;
  const parentMemory = memoryRepo.findByChannel(parentChannelId);
  const snapshot = ConversationMemory.fromSnapshot(parentMemory)
    .forkFor(childChannelId)
    .toSnapshot();

  const childChannel = Channel.open(childChannelId, 'concurrent', {
    parentChannelId,
    workflowRef: activeChannel.workflowRef,
  }).toSnapshot();
  channelRepo.save(childChannel);
  memoryRepo.save(snapshot);

  const exchange = InstructionExchange.receive(ids.exchangeId, childChannelId, instruction).toSnapshot();
  conversationRepo.save(Session.start(childChannelId).recordExchange(exchange).toSnapshot());

  const recipe = activeChannel.workflowRef
    ? registry.findDefinition(activeChannel.workflowRef)
    : undefined;
  const execution = Plan.start(ids.executionId, childChannelId, exchange.id, {
    workflowRef: activeChannel.workflowRef,
  }).toSnapshot();
  executionRepo.save(execution);
  const memory = memoryRepo.findByChannel(childChannelId);

  return { childChannelId, exchange, execution, memory, recipe };
};

const recordProposedPlan = (input: {
  childChannelId: string;
  exchange: Exchange;
  execution: PlanExecution;
  plan: PlanExecution;
  executionRepo: ExecutionRepository;
  conversationRepo: ConversationRepository;
}): void => {
  const {
    childChannelId,
    exchange,
    execution,
    plan,
    executionRepo,
    conversationRepo,
  } = input;
  const current = executionRepo.findById(execution.id);
  const currentConversation = conversationRepo.findByChannel(childChannelId);
  const proposal = ExecutionPlanConversation.from({
    conversation: currentConversation,
    exchange,
    execution,
    currentExecution: current,
  }).presentProposal(plan);
  executionRepo.update(execution.id, proposal.execution);
  conversationRepo.save(proposal.conversation);
};

const recordRequestedCoordination = (input: {
  childChannelId: string;
  exchange: Exchange;
  execution: PlanExecution;
  adjustmentId: string;
  stepId: string;
  executionRepo: ExecutionRepository;
  conversationRepo: ConversationRepository;
}): void => {
  const {
    childChannelId,
    exchange,
    execution,
    adjustmentId,
    stepId,
    executionRepo,
    conversationRepo,
  } = input;
  const current = executionRepo.findById(execution.id);
  const currentConversation = conversationRepo.findByChannel(childChannelId);
  const coordination = ExecutionPlanConversation.from({
    conversation: currentConversation,
    exchange,
    execution,
    currentExecution: current,
  }).requestCoordination({ adjustmentId, stepId });
  if (coordination.execution) {
    executionRepo.update(execution.id, coordination.execution);
  }
  conversationRepo.save(coordination.conversation);
};

const recordConcludedPlanStep = (input: {
  executionId: string;
  stepId: string;
  executionRepo: ExecutionRepository;
}): void => {
  const { executionId, stepId, executionRepo } = input;
  const current = executionRepo.findById(executionId);
  const updated = stepConcludedFromExecution(current, stepId);
  if (!updated) return;
  executionRepo.update(executionId, updated);
};
