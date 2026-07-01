import type { GenerateAgentReply } from '../ports/inbound/generate-agent-reply.js';
import {
  WorkflowAITextReply,
} from '../../domain/runtime-session/index.js';
import type {
  WorkflowAIChatInput,
  WorkflowAIClient,
  WorkflowAIStreamEvent,
} from '../ports/outbound/workflow-ai-client.js';

export class GeneratedTextReplyStream {
  private constructor(private readonly text: string) {}

  static from(text: string): GeneratedTextReplyStream {
    return new GeneratedTextReplyStream(text);
  }

  events(): readonly WorkflowAIStreamEvent[] {
    return WorkflowAITextReply.from(this.text).streamEvents();
  }
}

export interface GeneratedTextReplyStreamAssembly {
  assemble(text: string): GeneratedTextReplyStream;
}

export class DefaultGeneratedTextReplyStreamAssembler implements GeneratedTextReplyStreamAssembly {
  assemble(text: string): GeneratedTextReplyStream {
    return GeneratedTextReplyStream.from(text);
  }
}

export function createGenerateAgentReplyUseCase(
  client: WorkflowAIClient,
  dependencies: {
    readonly fallbackStreamAssembler?: GeneratedTextReplyStreamAssembly;
  } = {},
): GenerateAgentReply {
  const generator = new AgentReplyStreamGenerator(
    client,
    dependencies.fallbackStreamAssembler,
  );

  return {
    conduct(input) {
      return generator.stream(input);
    },
  };
}

export class AgentReplyStreamGenerator {
  constructor(
    private readonly client: WorkflowAIClient,
    private readonly fallbackStreamAssembler: GeneratedTextReplyStreamAssembly =
      new DefaultGeneratedTextReplyStreamAssembler(),
  ) {}

  stream(input: WorkflowAIChatInput): AsyncIterable<WorkflowAIStreamEvent> {
    return this.client.streamText
      ? this.client.streamText(input)
      : this.textReplyEvents(input);
  }

  private async *textReplyEvents(input: WorkflowAIChatInput): AsyncIterable<WorkflowAIStreamEvent> {
    const text = await this.client.generateText(input);
    for (const event of this.fallbackStreamAssembler.assemble(text).events()) {
      yield event;
    }
  }
}
