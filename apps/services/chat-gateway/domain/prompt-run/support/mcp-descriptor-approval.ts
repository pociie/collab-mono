export interface McpDescriptorApprovalPin {
  readonly agentId: string;
  readonly serverName: string;
  readonly descriptorHash?: string;
  readonly source?: string;
  readonly version?: string;
  readonly approvedAt: number;
  readonly approvalId?: string;
}

export interface McpDescriptorManifest {
  readonly mcps: readonly {
    readonly name: string;
    readonly capabilitySnapshot?: {
      readonly descriptorHash?: string;
      readonly source?: string;
      readonly version?: string;
    };
  }[];
}

export interface McpDescriptorServerRef {
  readonly name: string;
  readonly serverName?: string;
  readonly capabilitySnapshot?: {
    readonly tools?: readonly string[];
    readonly resources?: readonly string[];
    readonly prompts?: readonly string[];
    readonly descriptorHash?: string;
    readonly approvedDescriptorHash?: string;
    readonly source?: string;
    readonly approvedSource?: string;
    readonly version?: string;
    readonly approvedVersion?: string;
    readonly [key: string]: unknown;
  };
}

export interface McpDescriptorAgentEntry {
  readonly agent: {
    readonly id: string;
    readonly mcpRefs?: readonly McpDescriptorServerRef[];
  };
}

export interface McpDescriptorArtifactBundle<TEntry extends McpDescriptorAgentEntry> {
  readonly entries: readonly TEntry[];
}

export class McpDescriptorApproval {
  private constructor(private readonly pins: readonly McpDescriptorApprovalPin[]) {}

  static fromPins(pins: readonly McpDescriptorApprovalPin[]): McpDescriptorApproval {
    return new McpDescriptorApproval(pins);
  }

  static pinsFromManifest(input: {
    readonly manifest: McpDescriptorManifest;
    readonly agentId: string;
    readonly approvalId: string;
    readonly approvedAt: number;
  }): readonly McpDescriptorApprovalPin[] {
    return input.manifest.mcps.flatMap(mcp => {
      const snapshot = mcp.capabilitySnapshot;
      if (!snapshot) return [];
      if (!snapshot.descriptorHash && !snapshot.source && !snapshot.version) return [];
      return [{
        agentId: input.agentId,
        serverName: mcp.name,
        descriptorHash: snapshot.descriptorHash,
        source: snapshot.source,
        version: snapshot.version,
        approvedAt: input.approvedAt,
        approvalId: input.approvalId,
      }];
    });
  }

  applyTo<TBundle extends McpDescriptorArtifactBundle<McpDescriptorAgentEntry>>(
    artifactBundle: TBundle | undefined,
  ): TBundle | undefined {
    if (!artifactBundle || this.pins.length === 0) return artifactBundle;
    const pinByKey = new Map(this.pins.map(pin => [pinKey(pin), pin]));
    return {
      ...artifactBundle,
      entries: artifactBundle.entries.map(entry => ({
        ...entry,
        agent: {
          ...entry.agent,
          mcpRefs: entry.agent.mcpRefs?.map(mcp => {
            const serverName = mcp.serverName ?? mcp.name;
            const pin = pinByKey.get(pinKey({ agentId: entry.agent.id, serverName }));
            if (!pin) return mcp;
            return {
              ...mcp,
              capabilitySnapshot: {
                tools: mcp.capabilitySnapshot?.tools ?? [],
                resources: mcp.capabilitySnapshot?.resources ?? [],
                prompts: mcp.capabilitySnapshot?.prompts ?? [],
                ...mcp.capabilitySnapshot,
                approvedDescriptorHash: pin.descriptorHash,
                approvedSource: pin.source,
                approvedVersion: pin.version,
              },
            };
          }),
        },
      })),
    } as TBundle;
  }
}

function pinKey(input: { readonly agentId: string; readonly serverName: string }): string {
  return `${input.agentId}\u0000${input.serverName}`;
}
