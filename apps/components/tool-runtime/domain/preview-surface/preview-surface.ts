import type { ToolProvidedInterface } from '../tool-interface/index.js';
import type { ToolSettingsFormManifest } from '../tool-settings/index.js';

export type ToolSurfaceDescriptor = {
  id: string;
  appId: string;
  label: string;
  description: string;
  urlEnvKey?: string;
  urlFallback?: string;
  settings?: ToolSettingsFormManifest;
  service: string;
  providedInterfaces: ToolProvidedInterface[];
};
