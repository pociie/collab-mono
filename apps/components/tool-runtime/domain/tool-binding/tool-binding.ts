export type ToolBindingLaunchOverrides = {
  toolBaseUrl?: string | null;
  surfaceUrl?: string | null;
};

export type ToolBinding = {
  id: string;
  toolId: string;
  surfaceId?: string;
  enabled: boolean;
  launchOverrides?: ToolBindingLaunchOverrides;
};

export type ToolBindingManifest = {
  bindings: ToolBinding[];
};
