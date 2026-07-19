import type { ToolBindingManifest } from '../tool-binding/index.js';
import type { ToolInterfaceCapability } from '../tool-interface/index.js';
import type { ToolSettingsFormManifest, ToolSettingsSnapshot } from '../tool-settings/index.js';
import type { ToolDependencyDescriptor, ToolKind, ToolServiceDependencyDescriptor } from '../tool/index.js';

export type ToolManifestSchemaVersion = 'collab-tools/v1';

export type ToolInterfaceManifestEntry =
  | ToolInterfaceCapability
  | {
    id?: string;
    label?: string;
    capability: ToolInterfaceCapability;
    required?: boolean;
    readyByDefault?: boolean;
  };

export type DesignToolManifest = {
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
  requiredInterfaces: ToolInterfaceManifestEntry[];
  optionalInterfaces?: ToolInterfaceManifestEntry[];
};

export type DesignSurfaceManifest = {
  id: string;
  appId: string;
  label: string;
  description: string;
  service: string;
  urlEnvKey?: string;
  urlFallback?: string;
  settings?: ToolSettingsFormManifest;
  previewProtocol?: 'collab-design-preview/v1' | string;
  providedServices?: ToolServiceDependencyDescriptor[];
  providedInterfaces: ToolInterfaceManifestEntry[];
};

export type ToolManifestRoot = {
  schemaVersion: ToolManifestSchemaVersion;
  tools: string[];
  surfaces: string[];
  bindings?: string;
  settings?: string;
};

export type ToolManifestBundle = {
  schemaVersion: ToolManifestSchemaVersion;
  tools: DesignToolManifest[];
  surfaces: DesignSurfaceManifest[];
  bindings?: ToolBindingManifest;
  settings?: ToolSettingsManifest;
};

export type ToolSettingsManifest = {
  settings: ToolSettingsSnapshot[];
};
