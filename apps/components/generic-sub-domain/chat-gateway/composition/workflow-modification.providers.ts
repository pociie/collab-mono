import type { Provider } from '@nestjs/common';
import {
  TEAM_MODEL_SETTINGS_READER,
  type TeamModelSettingsReader,
} from '../application/ports/outbound/model-settings/team-model-settings.js';
import {
  MODEL_CLIENT_FACTORY,
  type ModelClientFactory,
} from '../application/ports/outbound/runtime/runtime-model-client.js';
import {
  WORKFLOW_MODIFICATION_PARSER,
  type WorkflowModificationParser,
} from '../application/ports/outbound/workflow/workflow-modification-parser.js';
import {
  CHAT_PROMPT_CLIENT_PUBLISHER,
  type WorkflowModificationPublisher,
} from '../application/ports/outbound/publisher/chat-prompt-client-publisher.js';
import {
  PARSE_WORKFLOW_MODIFICATION,
  type ParseWorkflowModification,
} from '../application/ports/inbound/workflow-modification-use-case-ports.js';
import { WorkflowModificationService } from '../application/use-cases/workflow-modification/workflow-modification.service.js';

export const WORKFLOW_MODIFICATION_PROVIDERS: Provider[] = [
  {
    provide: PARSE_WORKFLOW_MODIFICATION,
    inject: [
      TEAM_MODEL_SETTINGS_READER,
      MODEL_CLIENT_FACTORY,
      WORKFLOW_MODIFICATION_PARSER,
      CHAT_PROMPT_CLIENT_PUBLISHER,
    ],
    useFactory: (
      teamModelSettingsReader: TeamModelSettingsReader,
      modelClientFactory: ModelClientFactory,
      parser: WorkflowModificationParser,
      clientPublisher: WorkflowModificationPublisher,
    ): ParseWorkflowModification => new WorkflowModificationService(
      teamModelSettingsReader,
      modelClientFactory,
      parser,
      clientPublisher,
    ),
  },
];
