import type { Provider } from '@nestjs/common';
import {
  MCP_DESCRIPTOR_APPROVAL_CACHE,
  type McpDescriptorApprovalCache,
} from '../application/ports/outbound/agent-artifact/mcp-descriptor-approval-cache.js';
import {
  CHAT_PROMPT_CLIENT_PUBLISHER,
  type ChatPromptClientPublisher,
} from '../application/ports/outbound/publisher/chat-prompt-client-publisher.js';
import {
  WORKSPACE_EDIT_APPLIER,
  type WorkspaceEditApplier,
} from '../application/ports/outbound/workspace/workspace-edit-applier.js';
import {
  WorkspaceApprovalResolutionWorkflowService,
  type WorkspaceApprovalResolutionApplier,
} from '../application/use-cases/approvals/resolution/workspace-approval-resolution-workflow.service.js';
import { ApprovalRegistryService } from '../application/use-cases/approvals/registry/approval-registry.service.js';
import { WorkspaceApprovalDecisionWorkflowService } from '../application/use-cases/approvals/workflow/workspace-approval-decision-workflow.service.js';
import { WorkspaceApprovalWorkflowService } from '../application/use-cases/approvals/workflow/workspace-approval-workflow.service.js';
import { RunRegistryService } from '../application/use-cases/chat-prompt/run/run-registry.service.js';
import {
  WORKSPACE_APPROVAL_RESOLUTION_REQUESTER,
  type WorkspaceApprovalResolutionRequester,
} from '../application/ports/outbound/approval/workspace-approval-resolution-requester.js';
import {
  RESOLVE_WORKSPACE_APPROVAL,
} from '../application/ports/inbound/workspace-approval-use-case-ports.js';

export const WORKSPACE_APPROVAL_WORKFLOW_PROVIDERS: Provider[] = [
  ApprovalRegistryService,
  {
    provide: WorkspaceApprovalDecisionWorkflowService,
    inject: [
      WORKSPACE_APPROVAL_RESOLUTION_REQUESTER,
      WorkspaceApprovalResolutionWorkflowService,
      RunRegistryService,
    ],
    useFactory: (
      resolutionRequester: WorkspaceApprovalResolutionRequester,
      resolution: WorkspaceApprovalResolutionApplier,
      runs: RunRegistryService,
    ) => new WorkspaceApprovalDecisionWorkflowService(resolutionRequester, resolution, runs),
  },
  {
    provide: RESOLVE_WORKSPACE_APPROVAL,
    useExisting: WorkspaceApprovalDecisionWorkflowService,
  },
  {
    provide: WorkspaceApprovalWorkflowService,
    inject: [MCP_DESCRIPTOR_APPROVAL_CACHE, CHAT_PROMPT_CLIENT_PUBLISHER, WORKSPACE_EDIT_APPLIER],
    useFactory: (
      mcpDescriptorApprovalCache: McpDescriptorApprovalCache,
      clientPublisher: ChatPromptClientPublisher,
      workspaceEditApplier: WorkspaceEditApplier,
    ) => new WorkspaceApprovalWorkflowService(
      mcpDescriptorApprovalCache,
      clientPublisher,
      workspaceEditApplier,
    ),
  },
];
