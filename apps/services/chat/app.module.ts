import 'reflect-metadata';
import { Module } from '@nestjs/common';
import { ChatGateway } from './chat.gateway.js';
import {
  createChatComposition,
  InMemoryShareSessionStore,
  createGoalWorkflowRegistry,
  DaprEventPublisher,
} from '@collab/feature-chat/openai';
import { DaprClient } from '@dapr/dapr';

// InstructionProcessor stub — @openai/agents 연동 전 단계
// Phase 3 (SDK 연동) 시 createOpenAIInstructionProcessor로 교체한다
const stubProcessor = {
  conductSingle: () => {},
  conductPlan: () => {},
  halt: (_executionId: string) => {},
};

const dapr = new DaprClient();
const eventPublisher = new DaprEventPublisher(dapr);
const sessionStore = new InMemoryShareSessionStore();

// WorkflowRegistry: goal 모듈의 GoalWorkflowExecution 기반 ACL 어댑터
// GoalWorkflowExecution 목록은 런타임에 engine AST로부터 채워진다
const registry = createGoalWorkflowRegistry([]);

const composition = createChatComposition(
  stubProcessor,
  registry,
  sessionStore,
  eventPublisher,
);

@Module({
  providers: [
    ChatGateway,
    { provide: 'OPEN_CHAT_SESSION',   useValue: composition.openChatSession },
    { provide: 'PUBLISH_MESSAGE',     useValue: composition.publishMessage },
    { provide: 'RECEIVE_INSTRUCTION', useValue: composition.receiveInstruction },
    { provide: 'HALT_EXECUTION',      useValue: composition.haltExecution },
    { provide: 'CONFIRM_PLAN',        useValue: composition.confirmExecutionPlan },
    { provide: 'SUBMIT_ADJUSTMENT',   useValue: composition.submitAdjustment },
    { provide: 'CLOSE_DISCUSSION',    useValue: composition.closeDiscussion },
  ],
})
export class AppModule {}
