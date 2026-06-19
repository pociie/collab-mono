export type AgentToolCapability =
  | 'web.fetch'
  | 'browser.fetch'
  | 'browser.open'
  | 'git'
  | 'github'
  | 'node'
  | 'python'
  | 'ai.runtime'
  | 'local.command';

export type AgentToolResultStatus = 'success' | 'partial' | 'failed' | 'skipped';

export interface AgentToolDescriptor {
  readonly name: string;
  readonly executablePath: string;
  readonly capabilities: readonly AgentToolCapability[];
}

export interface AgentToolResult {
  readonly toolName: string;
  readonly capability: AgentToolCapability;
  readonly status: AgentToolResultStatus;
  readonly target?: string;
  readonly summary: string;
  readonly content?: string;
  readonly error?: string;
}

export interface AgentToolContextSnapshot {
  readonly tools: readonly AgentToolDescriptor[];
  readonly results: readonly AgentToolResult[];
}

export interface AgentToolPlanItem {
  readonly capability: AgentToolCapability;
  readonly target: string;
  readonly reason: string;
}

export interface AgentToolPlan {
  readonly items: readonly AgentToolPlanItem[];
}
