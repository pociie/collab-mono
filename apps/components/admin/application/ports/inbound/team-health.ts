export interface ReadTeamHealth {
  conduct(): Promise<{ readonly ok: boolean }>;
}
