import type { RuntimeCapabilityIndexSnapshot } from '../../../domain/runtime-context-discovery/index.js';

export interface DiscoverRuntimeCapabilityIndexInput {
  readonly workspaceRoot: string;
  readonly requestRefId: string;
  readonly sourceRevision?: string;
}

export interface RuntimeCapabilityIndexDiscovery {
  discover(input: DiscoverRuntimeCapabilityIndexInput): Promise<RuntimeCapabilityIndexSnapshot>;
}
