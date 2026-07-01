import type {
  ChatPromptClientPort,
} from '../../ports/client/chat-client-port.js';
import type {
  ModelClientFactory,
} from '../../ports/outbound/runtime/runtime-model-client.js';
import type {
  WorkflowModificationParser,
} from '../../ports/outbound/workflow/workflow-modification-parser.js';
import type {
  ParseWorkflowModification,
  WorkflowModificationParsingRequest,
} from '../../ports/inbound/workflow-modification-use-case-ports.js';
import type {
  WorkflowModification,
} from '../../../domain/workflow-modification/index.js';
import type {
  TeamModelSettingsReader,
} from '../../ports/outbound/model-settings/team-model-settings.js';
import type {
  WorkflowModificationPublisher,
} from '../../ports/outbound/publisher/chat-prompt-client-publisher.js';

export class WorkflowModificationService implements ParseWorkflowModification {
  constructor(
    private readonly teamModelSettingsReader: TeamModelSettingsReader,
    private readonly modelClientFactory: ModelClientFactory,
    private readonly parser: WorkflowModificationParser,
    private readonly publisher: WorkflowModificationPublisher,
  ) {}

  async propose(request: WorkflowModificationParsingRequest): Promise<WorkflowModification | null> {
    const { modelProviders, modelAuth } = await this.teamModelSettingsReader.read(request.teamId, request.userId);
    const { client: aiClient } = this.modelClientFactory.create({
      providers: modelProviders,
      auth: modelAuth,
    });
    if (!aiClient) return null;
    return this.parser.parse({
      text: request.text,
      stepContext: request.stepContext,
      aiClient,
    });
  }

  async proposeSafely(request: WorkflowModificationParsingRequest): Promise<WorkflowModification | null> {
    return this.propose(request).catch(() => null);
  }

  async proposeForClient(
    client: ChatPromptClientPort,
    request: WorkflowModificationParsingRequest,
  ): Promise<void> {
    this.publisher.workflowModificationProposed(client, await this.proposeSafely(request));
  }
}
