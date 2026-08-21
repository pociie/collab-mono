export type InspectionProfile = 'orca-codex';

export interface ToolSurfaceInspection {
  readonly kind: 'tool-surface-inspection/v1';
  readonly profile: InspectionProfile;
  readonly observedAt: string;
  readonly surfaces: Readonly<Record<string, unknown>>;
  readonly limitations: readonly string[];
  readonly authorityEffect: 'none';
}

export interface ToolSurfaceInspectionPort {
  inspect(profile: InspectionProfile): Promise<ToolSurfaceInspection>;
}

export class InspectToolSurface {
  constructor(private readonly inspection: ToolSurfaceInspectionPort) {}

  async execute(profile: InspectionProfile): Promise<ToolSurfaceInspection> {
    return await this.inspection.inspect(profile);
  }
}
