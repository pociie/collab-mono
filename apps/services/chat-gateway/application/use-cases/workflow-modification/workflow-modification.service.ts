import { Inject, Injectable } from '@nestjs/common';
import type {
  ModelClientFactory,
  StepContextDto,
  TeamModelSettingsReader,
  WorkflowModification,
  WorkflowModificationParser,
} from '../../ports/outbound/chat-prompt-ports.js';
import {
  MODEL_CLIENT_FACTORY,
  TEAM_MODEL_SETTINGS_READER,
  WORKFLOW_MODIFICATION_PARSER,
} from '../../ports/outbound/chat-prompt-ports.js';

export type WorkflowModificationRequestDto = {
  teamId: string;
  userId: string;
  text: string;
  stepContext: StepContextDto[];
};

@Injectable()
export class WorkflowModificationService {
  constructor(
    @Inject(TEAM_MODEL_SETTINGS_READER)
    private readonly teamModelSettingsReader: TeamModelSettingsReader,
    @Inject(MODEL_CLIENT_FACTORY)
    private readonly modelClientFactory: ModelClientFactory,
    @Inject(WORKFLOW_MODIFICATION_PARSER)
    private readonly parser: WorkflowModificationParser,
  ) {}

  async propose(dto: WorkflowModificationRequestDto): Promise<WorkflowModification | null> {
    const { modelProviders, modelAuth } = await this.teamModelSettingsReader.read(dto.teamId, dto.userId);
    const { client: aiClient } = this.modelClientFactory.create({
      providers: modelProviders,
      auth: modelAuth,
    });
    if (!aiClient) return null;
    return this.parser.parse({
      text: dto.text,
      stepContext: dto.stepContext,
      aiClient,
    });
  }
}

export type { StepContextDto };
