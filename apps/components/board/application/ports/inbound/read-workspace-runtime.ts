export interface ReadWorkspaceRevision {
  conduct(): Promise<{
    readonly revision: string;
    readonly syncedAt?: string;
  }>;
}

export interface ReadWorkspaceHealth {
  conduct(): Promise<{
    readonly ok: boolean;
    readonly graphReady: boolean;
  }>;
}

export interface ReadWorkspaceDiagnosticsInput {
  readonly teamId?: string;
}

export interface ReadWorkspaceDiagnostics {
  conduct(input: ReadWorkspaceDiagnosticsInput): Promise<{
    readonly adapter: string;
    readonly revision: string;
    readonly totalDocs: number;
    readonly error?: string;
    readonly docs: Array<{
      readonly id: string;
      readonly title: string;
      readonly teamId: string;
      readonly projectId: string;
      readonly workAreaId: string;
      readonly dueDateRaw: string;
      readonly dueDateValid: boolean;
    }>;
  }>;
}
