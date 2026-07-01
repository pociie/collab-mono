import {
  authAliasesForModelProvider,
  resolveChatRuntimeToolPolicy,
  selectRuntimeAgentClaim,
  summarizeAgentRuntimeProfile,
} from '../application/chat-runtime-policy.js';
import {
  compactChatRuntimeContextRefs,
  type ChatRuntimeContextCompactionResult,
  type ChatRuntimeContextRef,
} from '../domain/context-package/index.js';
import {
  resolveRuntimeFilesystemSandboxPolicy,
  RuntimeFilesystemSandboxPolicyResolver,
} from '../application/runtime-filesystem-sandbox.js';
import type {
  AgentRuntimeUserProfile,
} from '../application/runtime-agent-profile.js';
import type {
  ChatRuntimeAgentClaim,
  ChatRuntimeAgentEntry,
  ChatRuntimeRoute,
  ChatRuntimeWorkflowDeclaration,
} from '../application/chat-runtime-policy.js';
import type {
  ResolveRuntimeFilesystemSandboxInput,
  RuntimeFilesystemSandboxPolicy,
} from '../application/runtime-filesystem-sandbox.js';
import type {
  WorkflowAIToolPolicy,
} from '../application/ports/outbound/workflow-ai-client.js';

export type {
  ChatRuntimeAgentClaim,
  ChatRuntimeAgentEntry,
} from '../application/chat-runtime-policy.js';

export function modelProviderAuthAliases(
  providerId: string | undefined,
): readonly string[] {
  return authAliasesForModelProvider(providerId);
}

export function runtimeToolPolicyForChat(
  base: WorkflowAIToolPolicy | undefined,
  workspacePath: string | undefined,
): WorkflowAIToolPolicy {
  return resolveChatRuntimeToolPolicy(base, workspacePath);
}

export function runtimeAgentClaimForChat<TAgentEntry extends ChatRuntimeAgentEntry>(
  route: ChatRuntimeRoute,
  content: string,
  settings: {
    readonly entries: readonly TAgentEntry[];
    readonly declarations: readonly ChatRuntimeWorkflowDeclaration[];
  },
  profile: AgentRuntimeUserProfile | undefined,
): ChatRuntimeAgentClaim<TAgentEntry> {
  return selectRuntimeAgentClaim(route, content, settings, profile);
}

export function runtimeAgentProfileSummary(
  profile: AgentRuntimeUserProfile | undefined,
): string {
  return summarizeAgentRuntimeProfile(profile);
}

export function runtimeContextRefsWithinBudget<TContextRef extends ChatRuntimeContextRef>(
  refs: readonly TContextRef[],
): ChatRuntimeContextCompactionResult<TContextRef> {
  return compactChatRuntimeContextRefs(refs);
}

export function runtimeFilesystemSandboxForChat(input: {
  readonly workspaceRoot?: ResolveRuntimeFilesystemSandboxInput['workspaceRoot'];
  readonly artifactRoot?: ResolveRuntimeFilesystemSandboxInput['artifactRoot'];
  readonly sessionRoot?: ResolveRuntimeFilesystemSandboxInput['sessionRoot'];
  readonly tempRoot?: ResolveRuntimeFilesystemSandboxInput['tempRoot'];
  readonly toolPolicy?: ResolveRuntimeFilesystemSandboxInput['toolPolicy'];
  readonly surface?: ResolveRuntimeFilesystemSandboxInput['surface'];
}): RuntimeFilesystemSandboxPolicy {
  return resolveRuntimeFilesystemSandboxPolicy(
    input,
    new RuntimeFilesystemSandboxPolicyResolver(),
  );
}
