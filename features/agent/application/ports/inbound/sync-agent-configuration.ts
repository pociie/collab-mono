export type SyncOutcome = { syncedAgentIds: string[] };

export interface SyncAgentConfiguration {
  conduct(input: { baseAgentId: string }): SyncOutcome;
}
