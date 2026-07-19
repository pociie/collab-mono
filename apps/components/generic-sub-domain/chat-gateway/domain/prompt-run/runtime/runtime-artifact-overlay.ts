export interface RuntimeArtifactOverlayAgent {
  readonly id: string;
  readonly instructions?: string;
  readonly scope: readonly string[];
  readonly skills?: readonly string[];
  readonly mcps?: readonly string[];
  readonly assistantHooks?: readonly string[];
}

export interface RuntimeArtifactOverlayEntry {
  readonly agent: RuntimeArtifactOverlayAgent;
}

export interface RuntimeArtifactOverlayBundle<TEntry extends RuntimeArtifactOverlayEntry> {
  readonly entries: readonly TEntry[];
}

export interface RuntimeArtifactTeamSettings<TEntry extends RuntimeArtifactOverlayEntry> {
  readonly entries: readonly TEntry[];
}

export interface RuntimeArtifactOverrideDiagnostic {
  readonly agentId: string;
  readonly fields: readonly string[];
  readonly source: 'compiled-artifact-overrides-team-settings';
}

export class RuntimeArtifactOverlay<TEntry extends RuntimeArtifactOverlayEntry> {
  private constructor(private readonly bundle: RuntimeArtifactOverlayBundle<TEntry> | undefined) {}

  static from<TEntry extends RuntimeArtifactOverlayEntry>(
    bundle: RuntimeArtifactOverlayBundle<TEntry> | undefined,
  ): RuntimeArtifactOverlay<TEntry> {
    return new RuntimeArtifactOverlay(bundle);
  }

  applyTo<TSettings extends RuntimeArtifactTeamSettings<TEntry>>(settings: TSettings): TSettings {
    if (!this.bundle?.entries.length) return settings;
    const artifactIds = new Set(this.bundle.entries.map(entry => entry.agent.id));
    return {
      ...settings,
      entries: [
        ...this.bundle.entries,
        ...settings.entries.filter(entry => !artifactIds.has(entry.agent.id)),
      ],
    };
  }

  diagnosticsAgainst(settings: RuntimeArtifactTeamSettings<TEntry>): readonly RuntimeArtifactOverrideDiagnostic[] {
    if (!this.bundle?.entries.length) return [];
    const teamEntries = new Map(settings.entries.map(entry => [entry.agent.id, entry]));
    return this.bundle.entries.flatMap(artifactEntry => {
      const teamEntry = teamEntries.get(artifactEntry.agent.id);
      if (!teamEntry) return [];
      const fields: string[] = [];
      if ((artifactEntry.agent.instructions ?? '') !== (teamEntry.agent.instructions ?? '')) fields.push('instructions');
      if (differs(artifactEntry.agent.scope, teamEntry.agent.scope)) fields.push('scope');
      if (differs(artifactEntry.agent.skills, teamEntry.agent.skills)) fields.push('skills');
      if (differs(artifactEntry.agent.mcps, teamEntry.agent.mcps)) fields.push('mcps');
      if (differs(artifactEntry.agent.assistantHooks, teamEntry.agent.assistantHooks)) fields.push('assistantHooks');
      return fields.length
        ? [{
            agentId: artifactEntry.agent.id,
            fields,
            source: 'compiled-artifact-overrides-team-settings' as const,
          }]
        : [];
    });
  }
}

function differs(
  left: readonly string[] | undefined,
  right: readonly string[] | undefined,
): boolean {
  return JSON.stringify([...(left ?? [])].sort()) !== JSON.stringify([...(right ?? [])].sort());
}
