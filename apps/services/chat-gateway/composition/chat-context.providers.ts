import type { Provider } from '@nestjs/common';
import { ChatContextReviewerFactoryService } from '../adapters/outbound/context-reviewer/context-reviewer-client.js';
import { LocalWorkspaceContextLoaderService } from '../adapters/outbound/context-loader/local-workspace-context-loader.service.js';
import {
  CHAT_CONTEXT_REVIEWER_FACTORY,
} from '../application/ports/outbound/context/context-reviewer.js';
import {
  WORKSPACE_CONTEXT_LOADER,
} from '../application/ports/outbound/context/workspace-context-loader.js';

export const CHAT_CONTEXT_PROVIDERS: Provider[] = [
  {
    provide: CHAT_CONTEXT_REVIEWER_FACTORY,
    useClass: ChatContextReviewerFactoryService,
  },
  {
    provide: WORKSPACE_CONTEXT_LOADER,
    useClass: LocalWorkspaceContextLoaderService,
  },
];
