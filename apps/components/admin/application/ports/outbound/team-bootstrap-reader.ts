export interface TeamBootstrapDiagnostic {
  readonly code: string;
  readonly detail?: string;
}

export interface TeamBootstrapContext {
  readonly activeUserId: string;
  readonly activeTeamId: string;
  readonly workloadCapacityDays?: number;
}

export type TeamBootstrapResult =
  | { readonly ok: true; readonly context: TeamBootstrapContext }
  | { readonly ok: false; readonly diagnostics: readonly TeamBootstrapDiagnostic[] };

export interface TeamBootstrapReader {
  readonly bootstrap?: TeamBootstrapResult;
}
