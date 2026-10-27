import type { Provider } from '@nestjs/common';
import { CHAT_WORKFLOW_SUPPORT_PROVIDERS } from './chat-workflow-support.providers.js';
import { COORDINATION_PROVIDERS } from './coordination.providers.js';
import { PROMPT_RUN_PROVIDERS } from './prompt-run.providers.js';
import { WORKFLOW_MODIFICATION_PROVIDERS } from './workflow-modification.providers.js';
import { WORKSPACE_APPROVAL_PROVIDERS } from './workspace-approval.providers.js';
import { MISSION_WORKFLOW_PLANNING_PROVIDERS } from './mission-workflow-planning.providers.js';

export const CHAT_WORKFLOW_PROVIDERS: Provider[] = [
  ...CHAT_WORKFLOW_SUPPORT_PROVIDERS,
  ...WORKSPACE_APPROVAL_PROVIDERS,
  ...COORDINATION_PROVIDERS,
  ...PROMPT_RUN_PROVIDERS,
  ...WORKFLOW_MODIFICATION_PROVIDERS,
  ...MISSION_WORKFLOW_PLANNING_PROVIDERS,
];
