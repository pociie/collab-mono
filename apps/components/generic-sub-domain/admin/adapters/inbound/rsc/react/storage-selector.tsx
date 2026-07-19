'use client';

import { useState, useTransition } from 'react';
import type { StorageAdapterKind } from '../../../../read-model.js';

const ADAPTER_LABELS: Record<StorageAdapterKind, string> = {
  obsidian: 'Obsidian Vault',
  notion: 'Notion',
};

const ADAPTER_DESC: Record<StorageAdapterKind, string> = {
  obsidian: '로컬 Vault 경로의 .collab.yaml 파일을 읽습니다.',
  notion: 'Notion API로 데이터베이스에서 문서를 불러옵니다.',
};

export interface TeamStorageSelectorStatus {
  current?: StorageAdapterKind;
  available: StorageAdapterKind[];
  vaultPath?: string;
  notionConfigured: boolean;
  revision?: string;
  lastSyncedAt?: string;
  itemCount?: number;
  refreshMs?: number;
  error?: string;
}

export interface StorageSelectorProps {
  status: TeamStorageSelectorStatus;
  adminUrl: string;
  synchronizedAdminUrls?: string[];
}

export function StorageSelector({
  status,
  adminUrl,
  synchronizedAdminUrls = [],
}: StorageSelectorProps) {
  const [current, setCurrent] = useState<StorageAdapterKind | undefined>(status.current);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function switchAdapter(adapter: StorageAdapterKind) {
    if (adapter === current || isPending) return;

    setError(null);
    startTransition(async () => {
      try {
        const targets = [...new Set([adminUrl, ...synchronizedAdminUrls])];
        const responses = await Promise.all(
          targets.map(target =>
            fetch(`${target}/admin/storage`, {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify({ adapter }),
            }),
          ),
        );
        const failed = responses.find(response => !response.ok);
        if (failed) {
          const text = await failed.text();
          setError(`전환 실패 (${failed.status}): ${text}`);
          return;
        }
        setCurrent(adapter);
      } catch (err) {
        setError(err instanceof Error ? err.message : '네트워크 오류');
      }
    });
  }

  return (
    <div className="rsc-storage-selector" data-pending={isPending ? 'true' : undefined}>
      <div className="section-title rsc-storage-selector__title">저장소 선택</div>

      <div className="rsc-storage-selector__options">
        {status.available.map(adapter => {
          const isActive = adapter === current;
          const isDisabled =
            isPending ||
            (adapter === 'notion' && !status.notionConfigured) ||
            (adapter === 'obsidian' && !status.vaultPath);

          return (
            <button
              key={adapter}
              type="button"
              className="rsc-storage-selector__option"
              data-active={isActive ? 'true' : 'false'}
              disabled={isDisabled}
              aria-pressed={isActive}
              onClick={() => switchAdapter(adapter)}
              title={
                isDisabled
                  ? adapter === 'notion'
                    ? 'NOTION_API_KEY 또는 NOTION_TEAMS_DB_ID 환경 변수가 설정되지 않았습니다.'
                    : 'VAULT_PATH 환경 변수가 설정되지 않았습니다.'
                  : undefined
              }
            >
              <span className="rsc-storage-selector__label">{ADAPTER_LABELS[adapter]}</span>
              <span className="rsc-storage-selector__desc">{ADAPTER_DESC[adapter]}</span>
              {isActive && (
                <span className="rsc-storage-selector__badge" aria-label="현재 활성">
                  {isPending ? '로딩 중...' : '활성'}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {status.vaultPath && (
        <div className="rsc-storage-selector__meta">
          <span className="rsc-storage-selector__meta-key">Vault</span>
          <code className="rsc-storage-selector__meta-value">{status.vaultPath}</code>
        </div>
      )}

      {status.lastSyncedAt && (
        <div className="rsc-storage-selector__meta">
          <span className="rsc-storage-selector__meta-key">최근 동기화</span>
          <span className="rsc-storage-selector__meta-value">{status.lastSyncedAt}</span>
        </div>
      )}

      {status.error && (
        <div className="rsc-storage-selector__error" role="status">
          {status.error}
        </div>
      )}

      {error && (
        <div className="rsc-storage-selector__error" role="alert">
          {error}
        </div>
      )}
    </div>
  );
}
