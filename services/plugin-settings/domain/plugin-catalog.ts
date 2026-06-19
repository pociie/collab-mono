export interface PluginCatalogEntry {
  serviceId: string;
  slotIds: string[];
}

/**
 * Server-side authoritative mapping: pluginId → { serviceId, slotIds }.
 * Kept in sync with the client-side PLUGIN_CATALOG in preset/panels/plugins/types.ts,
 * but lives here so RSC services can filter slotPluginMap without touching the client bundle.
 */
export const SERVER_PLUGIN_CATALOG: Record<string, PluginCatalogEntry> = {
  'document-viewer': { serviceId: 'workspace.rsc', slotIds: ['doc-viewer'] },
  'report-viewer':   { serviceId: 'report.rsc',    slotIds: ['report-content'] },
  'design-editor':   { serviceId: 'report.rsc',    slotIds: ['design-mockup'] },
};

/** Inverted: slotId → serviceId, built once at module load. */
const SLOT_TO_SERVICE: Record<string, string> = {};
for (const { serviceId, slotIds } of Object.values(SERVER_PLUGIN_CATALOG)) {
  for (const slotId of slotIds) {
    SLOT_TO_SERVICE[slotId] = serviceId;
  }
}

/**
 * Filters a full slotPluginMap down to only the slots that belong to the
 * given serviceId. Unknown slots are excluded.
 */
export function filterSlotPluginMapByService(
  slotPluginMap: Record<string, string[]>,
  serviceId: string,
): Record<string, string[]> {
  return Object.fromEntries(
    Object.entries(slotPluginMap).filter(
      ([slotId]) => SLOT_TO_SERVICE[slotId] === serviceId,
    ),
  );
}
