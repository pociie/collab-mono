import type { Provider } from '@nestjs/common';
import { LocalWorkspaceEditApplierService } from '../adapters/outbound/workspace-edit/local-workspace-edit-applier.service.js';
import { WorkspaceDocumentClient } from '../adapters/outbound/workspace-document/workspace-document-client.js';
import { LocalWorkspaceRootResolverService } from '../adapters/outbound/workspace-root/local-workspace-root-resolver.service.js';
import { WORKSPACE_DOCUMENT_READER } from '../application/ports/outbound/workspace/workspace-document-reader.js';
import { WORKSPACE_EDIT_APPLIER } from '../application/ports/outbound/workspace/workspace-edit-applier.js';
import { WORKSPACE_ROOT_RESOLVER } from '../application/ports/outbound/workspace/workspace-root-resolver.js';
import {
  CHAT_GATEWAY_SECURITY_OPTIONS,
  type ChatGatewaySecurityOptions,
} from './security/chat-gateway-security.options.js';

export const WORKSPACE_PROVIDERS: Provider[] = [
  {
    provide: WORKSPACE_DOCUMENT_READER,
    useFactory: (options: ChatGatewaySecurityOptions): WorkspaceDocumentClient =>
      new WorkspaceDocumentClient(options.boardServiceUrl, options.serviceAuthorities.board),
    inject: [CHAT_GATEWAY_SECURITY_OPTIONS],
  },
  {
    provide: WORKSPACE_EDIT_APPLIER,
    useClass: LocalWorkspaceEditApplierService,
  },
  {
    provide: WORKSPACE_ROOT_RESOLVER,
    useClass: LocalWorkspaceRootResolverService,
  },
];
