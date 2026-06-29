/**
 * updatePluginSettingsWorkflow — Phase 8 item 7
 *
 * Toggles a plugin's active state for a specific slot in Personal Settings.
 * Optimistically patches the store's slotPluginMap, persists via PATCH
 * /team/personal-settings, then revalidates the viewer RSC endpoint so the
 * RemoteSlot reflects the new plugin configuration without a page reload.
 */

import { defineMutation } from '../mutations/application-mutation.js';
import { useWorkspaceDocumentUiStore } from '@/stores/workspace-document-ui-store.js';
import {
  getWorkspaceScopeSnapshot,
  getWorkspaceSlotPluginMap,
  patchWorkspaceSlotPluginMap,
} from '@/stores/project-workspace-updates.js';
import { httpVoid } from '@/application/http/http-client.js';

export interface UpdatePluginSettingsInput {
  userId: string;
  slotId: string;
  pluginId: string;
  activate: boolean;
}

function buildViewerEndpoint(teamId: string, userId: string, docId?: string): string {
  const teamParam = encodeURIComponent(teamId);
  const userParam = userId ? `&userId=${encodeURIComponent(userId)}` : '';
  const docParam = docId ? `&docId=${encodeURIComponent(docId)}` : '';
  return `/workspace.rsc?view=viewer&teamId=${teamParam}${userParam}${docParam}`;
}

function buildReportEndpoint(teamId: string, userId: string): string {
  const teamParam = encodeURIComponent(teamId);
  const userParam = userId ? `&userId=${encodeURIComponent(userId)}` : '';
  return `/report.rsc?view=share&teamId=${teamParam}${userParam}`;
}

interface SlotPluginCheckpoint {
  prevMap: Record<string, string[]>;
}

export const updatePluginSettingsWorkflow = defineMutation<
  UpdatePluginSettingsInput,
  void,
  SlotPluginCheckpoint
>({
  optimistic: {
    apply({ slotId, pluginId, activate }): SlotPluginCheckpoint {
      const prevMap = getWorkspaceSlotPluginMap();
      const prevIds = prevMap[slotId] ?? [];
      const nextIds = activate
        ? [...new Set([...prevIds, pluginId])]
        : prevIds.filter(id => id !== pluginId);
      patchWorkspaceSlotPluginMap({ ...prevMap, [slotId]: nextIds });
      return { prevMap };
    },
    rollback({ prevMap }): void {
      patchWorkspaceSlotPluginMap(prevMap);
    },
  },

  async execute({ userId, slotId, pluginId, activate }) {
    const currentMap = getWorkspaceSlotPluginMap();
    const currentIds = currentMap[slotId] ?? [];
    const nextIds = activate
      ? [...new Set([...currentIds, pluginId])]
      : currentIds.filter(id => id !== pluginId);
    const newMap = { ...currentMap, [slotId]: nextIds };

    await httpVoid('/team/personal-settings', {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ userId, slotPluginMap: newMap }),
      cache: 'no-store',
      errorMessage: '플러그인 설정을 저장하지 못했습니다.',
    });
  },

  afterCommit: [
    {
      async run({ runtime, input }) {
        const { teamId, userId } = getWorkspaceScopeSnapshot();
        const { activeDocumentId } = useWorkspaceDocumentUiStore.getState();

        // workspace.rsc 슬롯 무효화 (document-viewer 등)
        runtime.invalidateRscGeneration(
          buildViewerEndpoint(teamId, userId, activeDocumentId),
        );

        // report-viewer 플러그인은 report.rsc도 함께 무효화
        if (input.pluginId === 'report-viewer') {
          runtime.invalidateRscGeneration(
            buildReportEndpoint(teamId, userId),
          );
        }
      },
    },
  ],
});
