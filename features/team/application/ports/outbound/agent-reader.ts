export type AgentSummary = {
  readonly id: string;
  readonly name: string;
  readonly role: string;
  readonly color?: string;
  readonly tier: 'team' | 'personal';
};

export interface AgentReader {
  findSummaries(agentIds: string[]): AgentSummary[];
}
