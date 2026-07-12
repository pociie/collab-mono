import type { ToolInterfaceRequirement } from '../tool-interface/index.js';
import type { ToolSettingsFormManifest } from '../tool-settings/index.js';

export type ToolKind = 'design' | 'runtime' | 'document' | 'automation' | 'custom';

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
  requiredInterfaces: ToolInterfaceRequirement[];
  optionalInterfaces?: ToolInterfaceRequirement[];
};
