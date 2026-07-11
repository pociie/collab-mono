export type ToolInstallationStatus =
  | 'not-installed'
  | 'installed'
  | 'disabled'
  | 'needs-configuration';

export type ToolInstallation = {
  toolId: string;
  surfaceId?: string;
  status: ToolInstallationStatus;
  bindingId?: string;
};
