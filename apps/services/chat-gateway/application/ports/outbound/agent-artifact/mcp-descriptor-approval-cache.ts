import type {
  McpDescriptorApprovalPin,
} from '../../../../domain/prompt-run/index.js';

export const MCP_DESCRIPTOR_APPROVAL_CACHE = Symbol('MCP_DESCRIPTOR_APPROVAL_CACHE');

export interface McpDescriptorApprovalCache {
  read(input: {
    workspacePath?: string;
    userId: string;
    teamId: string;
  }): Promise<readonly McpDescriptorApprovalPin[]>;
  write(input: {
    workspacePath?: string;
    userId: string;
    teamId: string;
    pins: readonly McpDescriptorApprovalPin[];
  }): Promise<void>;
}
