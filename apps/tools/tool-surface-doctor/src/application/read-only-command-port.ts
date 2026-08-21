export interface ReadOnlyCommand {
  readonly key: 'orca-status' | 'codex-version' | 'codex-doctor' | 'codex-mcp-list';
  readonly executable: 'orca' | 'codex';
  readonly args: readonly string[];
}

export interface ReadOnlyCommandResult {
  readonly exitCode: number;
  readonly stdout: string;
  readonly stderr: string;
  readonly truncated: boolean;
}

export interface ReadOnlyCommandPort {
  run(command: ReadOnlyCommand): Promise<ReadOnlyCommandResult>;
}
