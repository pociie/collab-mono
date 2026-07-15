import type { ToolInterfaceRequirement } from '../tool-interface/index.js';
import type { ToolSettingsFormManifest } from '../tool-settings/index.js';

export type ToolKind = 'design' | 'runtime' | 'document' | 'automation' | 'custom';
export type ToolServiceCapability = 'http' | 'websocket' | 'rsc' | 'mcp';

export type ToolDependencyDescriptor = {
  id: string;
  label: string;
  required: boolean;
  versionRange?: string;
};

export type ToolServiceDependencyDescriptor = {
  id: string;
  label: string;
  service: string;
  required: boolean;
  capabilities: ToolServiceCapability[];
  urlEnvKey?: string;
  urlFallback?: string;
  healthPath?: string;
  rscPath?: string;
  devProcess?: string;
};

export type ToolDescriptor = {
  id: string;
  label: string;
  description: string;
  version: string;
  author: string;
  service: string;
  kind: ToolKind;
  accentToken: string;
  keywords: string[];
  launchBaseUrlEnvKey?: string;
  launchBaseUrlFallback?: string;
  settings?: ToolSettingsFormManifest;
  dependencies?: ToolDependencyDescriptor[];
  serviceDependencies?: ToolServiceDependencyDescriptor[];
  requiredInterfaces: ToolInterfaceRequirement[];
  optionalInterfaces?: ToolInterfaceRequirement[];
};
