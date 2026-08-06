import { useEffect, useMemo, useRef, useState } from 'react';
import { useModelConnectionStore } from '@/pages/preset/store/model-connection-store';
import { useUpdatePersonalAgentSettings } from '@/application/queries/use-agent-settings';
import { useProjectWorkspaceStore } from '@/stores/useProjectWorkspaceStore';
import { ModelProviderCard } from './connection/ModelProviderCard';
import { ClaudeConnectionDetail } from './connection/ClaudeConnectionDetail';
import { CodexConnectionDetail } from './connection/CodexConnectionDetail';
import { OllamaConnectionDetail } from './connection/OllamaConnectionDetail';
import { usePresetStore } from '../../../store/preset-store';
import { MODEL_PROVIDER_CONFIGS } from './model-provider-config';
import type { ModelAuthEntry } from '@collab/app-admin';
import { useTeamSessionAuthority } from '@/application/authorization/use-session-authority';

export function ModelConnectionPanel() {
  const { providers, detectAll } = useModelConnectionStore();
  const updateModelAuth = usePresetStore(state => state.updateModelAuth);
  const modelAuth = usePresetStore(state => state.modelAuth);
  const currentUserId = useProjectWorkspaceStore(state => state.currentUserId);
  const activeTeamId = useProjectWorkspaceStore(state => state.activeTeamId);
  const authority = useTeamSessionAuthority(activeTeamId || undefined);
  const updatePersonalSettings = useUpdatePersonalAgentSettings(currentUserId ?? '');
  const syncPersonalSettings = updatePersonalSettings.mutate;
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const lastSyncedSignature = useRef('');

  useEffect(() => {
    detectAll();
  }, [detectAll]);

  const modelAuthEntries = useMemo(
    () =>
      MODEL_PROVIDER_CONFIGS.map((config): ModelAuthEntry | undefined => {
        const conn = providers[config.id];
        if (!conn) return undefined;
        const models = conn.availableModels.length > 0 ? conn.availableModels : config.models;
        const connectionMethod = conn.connMethod === 'signin' ? 'cloudSignin' : 'cli';
        return {
          providerId: config.id,
          selectedModel: conn.selectedModel || models[0] || '',
          availableModels: models,
          modelCatalogRevision: conn.modelCatalogRevision,
          toolPolicy: modelAuth[config.id]?.toolPolicy,
          connectionMethod,
          authenticated: conn.status === 'connected',
          checkedAt: conn.checkedAt ? new Date(conn.checkedAt).toISOString() : undefined,
        };
      }).filter((entry): entry is ModelAuthEntry => Boolean(entry)),
    [providers, modelAuth],
  );

  useEffect(() => {
    for (const config of MODEL_PROVIDER_CONFIGS) {
      const conn = providers[config.id];
      if (!conn) continue;
      const models = conn.availableModels.length > 0 ? conn.availableModels : config.models;

      if (conn.status === 'connected') {
        updateModelAuth(config.id, {
          value: '',
          verified: true,
          selectedModel: conn.selectedModel || models[0] || '',
          availableModels: models,
          modelCatalogRevision: conn.modelCatalogRevision,
          connectionMethod: conn.connMethod === 'signin' ? 'cloudSignin' : 'cli',
          checkedAt: new Date(conn.checkedAt ?? Date.now()).toISOString(),
        });
      }

      if (conn.status === 'disconnected') {
        updateModelAuth(config.id, {
          verified: false,
          selectedModel: conn.selectedModel || models[0] || '',
          connectionMethod: conn.connMethod === 'signin' ? 'cloudSignin' : 'cli',
        });
      }
    }
  }, [providers, updateModelAuth]);

  useEffect(() => {
    if (!currentUserId || !authority.canWrite) return;
    const hasObservedCliState = MODEL_PROVIDER_CONFIGS.some(config => {
      const conn = providers[config.id];
      return Boolean(conn?.checkedAt || conn?.status === 'connected' || conn?.status === 'error');
    });
    if (!hasObservedCliState) return;

    const syncableEntries = modelAuthEntries.filter(entry => entry.authenticated);
    const signature = JSON.stringify(syncableEntries);
    if (signature === lastSyncedSignature.current) return;
    lastSyncedSignature.current = signature;

    syncPersonalSettings({ modelAuth: syncableEntries });
  }, [authority.canWrite, currentUserId, modelAuthEntries, providers, syncPersonalSettings]);

  function handleToggle(id: string) {
    setExpandedId(current => (current === id ? null : id));
  }

  return (
    <div className="eng-list">
      {MODEL_PROVIDER_CONFIGS.map(p => {
        const conn = providers[p.id];
        if (!conn) return null;
        return (
          <ModelProviderCard
            key={p.id}
            id={p.id}
            name={p.name}
            desc={p.description}
            color={p.color}
            status={conn.status}
            selectedModel={conn.selectedModel}
            expanded={expandedId === p.id}
            onToggle={() => handleToggle(p.id)}
          >
            {p.id === 'claude' && <ClaudeConnectionDetail />}
            {p.id === 'codex' && <CodexConnectionDetail />}
            {p.id === 'ollama' && <OllamaConnectionDetail />}
          </ModelProviderCard>
        );
      })}
    </div>
  );
}
