/**
 * Outbound port: resolves which plugins are active for the workspace.rsc viewer.
 *
 * The serviceId ('workspace.rsc') is baked into the adapter, not the port,
 * so this interface has no knowledge of other services' plugin slots.
 */
export interface WorkspaceViewerSettings {
  slotPluginMap: Record<string, string[]>;
}

export interface WorkspaceViewerSettingsReader {
  read(userId: string): Promise<WorkspaceViewerSettings>;
}
