import type {
  ReadOnlyCommand,
  ReadOnlyCommandPort,
} from '../../application/read-only-command-port.js';
import type {
  InspectionProfile,
  ToolSurfaceInspection,
  ToolSurfaceInspectionPort,
} from '../../application/tool-surface-inspection-port.js';

const commands: readonly ReadOnlyCommand[] = [
  { key: 'orca-status', executable: 'orca', args: ['status', '--json'] },
  { key: 'codex-version', executable: 'codex', args: ['--version'] },
  { key: 'codex-doctor', executable: 'codex', args: ['doctor', '--json'] },
  { key: 'codex-mcp-list', executable: 'codex', args: ['mcp', 'list'] },
];

const parseJson = (text: string): Record<string, unknown> | undefined => {
  try {
    const value: unknown = JSON.parse(text);
    return typeof value === 'object' && value !== null && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : undefined;
  } catch {
    return undefined;
  }
};

const sanitizedCapabilities = (value: unknown): readonly string[] =>
  Array.isArray(value)
    ? value
        .filter((item): item is string => typeof item === 'string' && /^[a-z0-9.-]+$/i.test(item))
        .sort()
    : [];

const mcpServerCount = (output: string): number => {
  const lines = output
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(Boolean);
  if (lines.some(line => /no mcp servers configured/i.test(line))) return 0;
  return lines.filter(line => !/^name\b/i.test(line) && !/^-{3,}/.test(line)).length;
};

export class OrcaCodexInspectionAdapter implements ToolSurfaceInspectionPort {
  constructor(
    private readonly runner: ReadOnlyCommandPort,
    private readonly clock: () => string = () => new Date().toISOString(),
  ) {}

  async inspect(profile: InspectionProfile): Promise<ToolSurfaceInspection> {
    if (profile !== 'orca-codex') throw new Error(`unsupported inspection profile: ${profile}`);
    const receipts = await Promise.all(
      commands.map(async command => [command.key, await this.runner.run(command)] as const),
    );
    const byKey = new Map(receipts);
    const orcaReceipt = byKey.get('orca-status');
    const orca = orcaReceipt ? parseJson(orcaReceipt.stdout) : undefined;
    const orcaResult =
      orca && typeof orca.result === 'object' && orca.result !== null
        ? (orca.result as Record<string, unknown>)
        : undefined;
    const runtime =
      orcaResult && typeof orcaResult.runtime === 'object' && orcaResult.runtime !== null
        ? (orcaResult.runtime as Record<string, unknown>)
        : undefined;
    const codexVersionReceipt = byKey.get('codex-version');
    const codexVersion = codexVersionReceipt?.stdout.match(
      /\d+\.\d+\.\d+(?:[-+][A-Za-z0-9.-]+)?/,
    )?.[0];
    const doctor = byKey.get('codex-doctor');
    const mcp = byKey.get('codex-mcp-list');

    return {
      kind: 'tool-surface-inspection/v1',
      profile,
      observedAt: this.clock(),
      surfaces: {
        orca: {
          available: orcaReceipt?.exitCode === 0,
          appVersion: typeof runtime?.appVersion === 'string' ? runtime.appVersion : null,
          runtimeState: typeof runtime?.state === 'string' ? runtime.state : 'unknown',
          advertisedCapabilities: sanitizedCapabilities(runtime?.capabilities),
        },
        codex: {
          available: codexVersionReceipt?.exitCode === 0,
          version: codexVersion ?? null,
          doctorCommandSucceeded: doctor?.exitCode === 0,
          mcpInventoryCommandSucceeded: mcp?.exitCode === 0,
          configuredMcpServerCount: mcp?.exitCode === 0 ? mcpServerCount(mcp.stdout) : null,
        },
      },
      limitations: [
        'inspection_is_read_only',
        'configuration_inventory_does_not_prove_protocol_initialization',
        'runtime_status_does_not_prove_agent_readiness',
        'no_task_ack_output_completion_archive_or_release_claim',
      ],
      authorityEffect: 'none',
    };
  }
}
