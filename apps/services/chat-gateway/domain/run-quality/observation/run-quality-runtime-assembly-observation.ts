import type {
  RunQualityTrace,
} from './run-quality-observation-types.js';

export interface RunQualityRuntimeAssemblyObservationSnapshot {
  readonly unresolvedSkillRefs: number;
  readonly riskyMcpApprovals: number;
}

export class RunQualityRuntimeAssemblyObservation {
  static from(traces: readonly RunQualityTrace[]): RunQualityRuntimeAssemblyObservationSnapshot {
    let unresolvedSkillRefs = 0;
    let riskyMcpApprovals = 0;

    for (const trace of traces) {
      if (trace.type !== 'context_assembly') continue;
      const detail = trace.detail && typeof trace.detail === 'object'
        ? trace.detail as { skillLoads?: unknown; mcpLoads?: unknown }
        : undefined;
      if (Array.isArray(detail?.skillLoads)) {
        unresolvedSkillRefs += detail.skillLoads.filter(item => {
          if (!item || typeof item !== 'object') return false;
          const skill = item as { packageRef?: unknown; descriptorPath?: unknown; path?: unknown; status?: unknown };
          return skill.status !== 'blocked_by_policy' && !skill.packageRef && !skill.descriptorPath && !skill.path;
        }).length;
      }
      if (Array.isArray(detail?.mcpLoads)) {
        riskyMcpApprovals += detail.mcpLoads.filter(item => {
          if (!item || typeof item !== 'object') return false;
          const mcp = item as {
            requiresApproval?: unknown;
            capabilitySnapshot?: {
              requiresConsent?: unknown;
              descriptorHash?: unknown;
              approvedDescriptorHash?: unknown;
              source?: unknown;
              approvedSource?: unknown;
              version?: unknown;
              approvedVersion?: unknown;
            };
          };
          const snapshot = mcp.capabilitySnapshot;
          const descriptorChanged = Boolean(
            typeof snapshot?.descriptorHash === 'string' &&
            typeof snapshot.approvedDescriptorHash === 'string' &&
            snapshot.descriptorHash !== snapshot.approvedDescriptorHash,
          );
          const sourceChanged = Boolean(
            typeof snapshot?.source === 'string' &&
            typeof snapshot.approvedSource === 'string' &&
            snapshot.source !== snapshot.approvedSource,
          );
          const versionChanged = Boolean(
            typeof snapshot?.version === 'string' &&
            typeof snapshot.approvedVersion === 'string' &&
            snapshot.version !== snapshot.approvedVersion,
          );

          return mcp.requiresApproval === true ||
            snapshot?.requiresConsent === true ||
            descriptorChanged ||
            sourceChanged ||
            versionChanged;
        }).length;
      }
    }

    return { unresolvedSkillRefs, riskyMcpApprovals };
  }
}
