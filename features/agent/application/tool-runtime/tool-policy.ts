import type {
  WorkflowAIToolExecutionProfile,
  WorkflowAIToolPolicy,
} from '../ports/outbound/workflow-ai-client.js';

export const DEFAULT_AGENT_TOOL_POLICY: Required<WorkflowAIToolPolicy> = {
  executionProfile: 'guided',
  webSearch: 'allowed',
  browserFetch: 'allowed',
  fileRead: 'workspaceOnly',
  shellCommand: 'disabled',
  workspaceEdit: 'proposalOnly',
  providerNativeTools: 'disabled',
  approvedRoots: [],
  blockedPatterns: [
    '**/.env',
    '**/.env.*',
    '**/secrets/**',
    '**/.ssh/**',
    '**/*token*',
  ],
};

const PROFILE_DEFAULTS: Record<WorkflowAIToolExecutionProfile, Required<WorkflowAIToolPolicy>> = {
  strict: {
    ...DEFAULT_AGENT_TOOL_POLICY,
    executionProfile: 'strict',
    webSearch: 'allowed',
    browserFetch: 'allowed',
    fileRead: 'workspaceOnly',
    shellCommand: 'disabled',
    workspaceEdit: 'proposalOnly',
    providerNativeTools: 'disabled',
  },
  guided: DEFAULT_AGENT_TOOL_POLICY,
  loosePersonal: {
    ...DEFAULT_AGENT_TOOL_POLICY,
    executionProfile: 'loosePersonal',
    webSearch: 'allowed',
    browserFetch: 'allowed',
    fileRead: 'workspaceOnly',
    shellCommand: 'readOnly',
    workspaceEdit: 'proposalOnly',
    providerNativeTools: 'allowed',
  },
};

export function resolveAgentToolPolicy(
  policy: WorkflowAIToolPolicy | undefined,
): Required<WorkflowAIToolPolicy> {
  const profile = policy?.executionProfile ?? DEFAULT_AGENT_TOOL_POLICY.executionProfile;
  const base = PROFILE_DEFAULTS[profile] ?? DEFAULT_AGENT_TOOL_POLICY;
  const resolved = { ...base, ...policy, executionProfile: profile };

  // Earlier guided presets stored browserFetch: disabled. Guided now means
  // "allow browser snapshots only when the planner sees a rendered-page need",
  // so keep strict as the only profile that hard-disables browser.fetch.
  if (profile === 'guided' && policy?.browserFetch === 'disabled') {
    return { ...resolved, browserFetch: 'allowed' };
  }

  return resolved;
}

function policyLine(label: string, value: string): string {
  return `- ${label}: ${value}`;
}

export function agentToolPolicyInstructions(policy: WorkflowAIToolPolicy | undefined): string {
  const p = resolveAgentToolPolicy(policy);

  return [
    'Collab Agent Runtime tool policy:',
    policyLine('Execution profile', p.executionProfile),
    policyLine('Web context', p.webSearch === 'allowed'
      ? 'Collab Runtime may prefetch public web context with locally installed tools before the model response is generated'
      : 'disabled'),
    policyLine('Browser context', p.browserFetch === 'allowed'
      ? 'Collab Runtime may use browser/snapshot fetch only when the planner detects a rendered-page need or the user explicitly asks for browser rendering'
      : 'disabled'),
    policyLine('Local file context', p.fileRead === 'workspaceOnly'
      ? 'Collab Runtime may read attached workspace files and approved workspace roots only'
      : p.fileRead === 'allowedRoots'
      ? 'Collab Runtime may read explicitly approved local context roots only'
      : 'disabled'),
    policyLine('Shell inspection', p.shellCommand === 'readOnly'
      ? 'read-only inspection may be performed by Collab Runtime when implemented for the selected request'
      : p.shellCommand === 'allowed'
      ? 'local shell tools are available through Collab Runtime policy gates when implemented for the selected request'
      : 'disabled'),
    policyLine('Workspace edits', p.workspaceEdit === 'proposalOnly'
      ? 'propose changes in text; do not assume direct file writes'
      : p.workspaceEdit === 'allowed'
      ? 'workspace edits may be performed only through Collab Runtime edit tools when implemented'
      : 'disabled'),
    policyLine('Provider native tools', p.providerNativeTools === 'allowed'
      ? 'allowed only when the selected provider adapter has explicit permission configuration for this workspace'
      : 'disabled; do not invoke provider-specific WebFetch, Bash, Read, Edit, or browser tools'),
    'Use any [Collab Local Tool Result] blocks in the user context as authoritative tool output for this turn.',
    'Do not ask for or invoke provider-specific tools such as Claude Code WebFetch for the same URL when a Collab Local Tool Result is already present.',
    'If Collab Runtime reports that a tool result is partial or failed, explain the limitation and continue with the available context instead of claiming that browser/tool permission was not approved.',
  ].join('\n');
}
