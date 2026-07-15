import type { ToolProvidedInterface } from '../tool-interface/index.js';
import type { ToolSettingsFormManifest } from '../tool-settings/index.js';
import type { ToolServiceDependencyDescriptor } from '../tool/index.js';

export type ToolSurfaceDescriptor = {
  id: string;
  appId: string;
  label: string;
  description: string;
  urlEnvKey?: string;
  urlFallback?: string;
  settings?: ToolSettingsFormManifest;
  service: string;
  providedServices?: ToolServiceDependencyDescriptor[];
  providedInterfaces: ToolProvidedInterface[];
};
