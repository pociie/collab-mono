import type { ToolInterfaceReadiness, ToolInterfaceReadinessStatus } from './domain/launch/index.js';
import type { ToolSurfaceDescriptor } from './domain/preview-surface/index.js';
import type { ToolSettingsFormManifest } from './domain/tool-settings/index.js';
import type { ToolInstallationStatus } from './domain/tool-installation/index.js';
import type { ToolDescriptor } from './domain/tool/index.js';

export type ToolCatalogEntry = {
  tool: ToolDescriptor;
  compatibleSurfaces: ToolSurfaceDescriptor[];
  selectedSurfaceId?: string;
  readiness: ToolInterfaceReadiness[];
  launch?: ToolLaunchReadModel;
};

export type ToolLaunchReadModel = {
  toolId: string;
  surfaceId?: string;
  url?: string;
  external: boolean;
  requiredInterfaces: ToolInterfaceReadiness[];
};

export type ToolSurfaceHealthReadModel = {
  toolId: string;
  surfaceId: string;
  status: 'ready' | 'not-running' | 'blocked' | 'needs-configuration';
  message: string;
  checkedUrl?: string;
};

export type PresetToolInterfaceEntry = {
  id: string;
  label: string;
  status: ToolInterfaceReadinessStatus;
  message: string;
};

export type PresetToolSurfaceEntry = {
  id: string;
  appId: string;
  label: string;
  description: string;
  service: string;
  selected: boolean;
  settings?: ToolSettingsFormManifest;
};

export type PresetToolAction = {
  id: string;
  label: string;
  url?: string;
  external: boolean;
  disabled: boolean;
};

export type PresetLinkedApplicationEntry = {
  surfaceId: string;
  label: string;
  service: string;
  adapterLabels: string[];
  enabled: boolean;
};

export type PresetToolCardEntry = {
  id: string;
  label: string;
  description: string;
  author: string;
  version: string;
  service: string;
  accent: string;
  keywords: string[];
  installStatus: ToolInstallationStatus;
  linkedApplications: PresetLinkedApplicationEntry[];
  actions: PresetToolAction[];
};

export type PresetToolEntry = {
  id: string;
  label: string;
  description: string;
  author: string;
  version: string;
  service: string;
  accent: string;
  keywords: string[];
  settings?: ToolSettingsFormManifest;
  interfaceSummary: string;
  readinessLabel: string;
  readinessTone: 'ready' | 'warning' | 'blocked' | 'neutral';
  requiredInterfaces: PresetToolInterfaceEntry[];
  compatibleSurfaces: PresetToolSurfaceEntry[];
  primaryAction?: PresetToolAction;
};
