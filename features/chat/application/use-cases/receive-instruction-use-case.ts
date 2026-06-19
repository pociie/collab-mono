import {
  canAccept,
  instructionReceived, instructionPosted, thinkingPosted,
  createSingleExecution, createPlanExecution, createConversation,
  openedChannel, forkContextFor,
  isReplyDelivered, isInstructionWithdrawn,
  isPlanProposed, isCoordinationRequested,
  planProposed, coordinationRequested, stepConcluded,
  replyDelivered,
  planCardPosted, coordinationCardPosted, replyPosted,
} from '../../domain/index.js';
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
): ReceiveInstruction => ({
  conduct({ channelId, content, authorId, ids }) {
    const channel = channelRepo.findById(channelId);
    if (!channel) throw new Error(`Channel not found: ${channelId}`);
    if (!canAccept(channel)) throw new Error('ChannelNotAcceptingError');

    const instruction = {
      id: ids.exchangeId + '-instr',
      content,
      authorId,
      context: { workflowRef: channel.workflowRef },
      sentAt: new Date(),
    };

    if (channel.policy === 'block') {
      const exchange = instructionReceived(ids.exchangeId, channelId, instruction);
      conversationRepo.addExchange(channelId, exchange);

      channelRepo.update(channelId, { status: 'blocked' });
      const instrMsg = instructionPosted(
        ids.exchangeId + '-msg', channelId, authorId, content, ids.exchangeId,
      );
      const thinkMsg = thinkingPosted(ids.exchangeId + '-think', channelId, ids.exchangeId);
      conversationRepo.addMessage(channelId, instrMsg);
      conversationRepo.addMessage(channelId, thinkMsg);

      const execution = createSingleExecution(ids.executionId, channelId, ids.exchangeId);
      executionRepo.save(execution);
      const memory = memoryRepo.findByChannel(channelId);

      processor.conductSingle(execution, memory, (event) => {
        if (isReplyDelivered(event)) {
          const settled = replyDelivered(exchange, event.exchange.reply!);
          conversationRepo.settleExchange(channelId, exchange.id, settled);
          const replyMsg = replyPosted(thinkMsg, thinkMsg.id + '-reply', settled.reply!.content);
          conversationRepo.substituteMessage(channelId, thinkMsg.id, replyMsg);
          memoryRepo.recordTurn(channelId, {
            role: 'participant', content, exchangeId: exchange.id, recordedAt: new Date(),
          });
          memoryRepo.recordTurn(channelId, {
            role: 'assistant', content: settled.reply!.content,
            exchangeId: exchange.id, recordedAt: new Date(),
          });
          channelRepo.update(channelId, { status: 'open' });
        } else if (isInstructionWithdrawn(event)) {
          channelRepo.update(channelId, { status: 'open' });
        }
      });

      return {
        outcome: 'accepted',
        channelId,
        exchangeId: exchange.id,
        executionId: execution.id,
      } satisfies InstructionOutcome;

    } else {
      // fork policy — 새 자식 채널 생성, 부모 채널은 잠기지 않음
      const childId = ids.childChannelId!;
      const parentMemory = memoryRepo.findByChannel(channelId);
      const snapshot = forkContextFor(parentMemory, childId);

      const childChannel = openedChannel(childId, 'concurrent', {
        parentChannelId: channelId,
        workflowRef: channel.workflowRef,
      });
      channelRepo.save(childChannel);
      memoryRepo.save(snapshot);
      conversationRepo.save(createConversation(childId));

      const exchange = instructionReceived(ids.exchangeId, childId, instruction);
      conversationRepo.addExchange(childId, exchange);

      const recipe = channel.workflowRef
        ? registry.findDefinition(channel.workflowRef)
        : undefined;
      const execution = createPlanExecution(ids.executionId, childId, exchange.id, {
        workflowRef: channel.workflowRef,
      });
      executionRepo.save(execution);
      const memory = memoryRepo.findByChannel(childId);

      processor.conductPlan(execution, recipe, memory, (event) => {
        if (isPlanProposed(event)) {
          const proposed = planProposed(execution, event.plan);
          executionRepo.update(execution.id, proposed);
          conversationRepo.addMessage(childId,
            planCardPosted(execution.id + '-card', childId, execution.id, exchange.id),
          );
        } else if (isCoordinationRequested(event)) {
          const updated = coordinationRequested(execution, event.adjustment.stepId);
          executionRepo.update(execution.id, updated);
          conversationRepo.addMessage(childId,
            coordinationCardPosted(
              event.adjustment.id + '-card', childId,
              event.adjustment.id, exchange.id,
            ),
          );
        } else if (event.kind === 'step_concluded') {
          const current = executionRepo.findById(execution.id);
          if (current && current.kind === 'plan') {
            const updated = stepConcluded(current, event.stepId);
            executionRepo.update(execution.id, updated);
          }
        }
      });

      return {
        outcome: 'forked',
        parentChannelId: channelId,
        childChannelId: childId,
        exchangeId: exchange.id,
        executionId: execution.id,
      } satisfies InstructionOutcome;
    }
  },
});
