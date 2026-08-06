import { useState } from 'react';
import type { WorkAreaDto } from '@collab/app-admin';
import { useNavigationQuery } from '@/application/queries/use-navigation-query';
import { useWorkAreaCatalogQuery } from '@/application/queries/use-work-area-catalog-query';
import { useEnabledWorkAreas } from '@/application/queries/use-enabled-work-areas';
import { useStorageStatusQuery } from '@/application/queries/use-storage-status-query';
import { useProjectWorkspaceStore } from '@/stores/useProjectWorkspaceStore';
import { useTeamSessionAuthority } from '@/application/authorization/use-session-authority';
import { EngineeringEmpty, EngineeringListRow } from '../components/EngineeringList';
import { SCOPE_META } from '../types';

interface WorkAreaListProps {
  localAreas?: WorkAreaDto[];
}

export function WorkAreaList({ localAreas = [] }: WorkAreaListProps) {
  const { data: navigation } = useNavigationQuery();
  const activeTeamId = useProjectWorkspaceStore(s => s.activeTeamId);
  const workspaceSource = useProjectWorkspaceStore(s => s.source);
  const teamId = activeTeamId || navigation?.activeTeamId || navigation?.teams?.[0]?.id;
  const authority = useTeamSessionAuthority(teamId);
  const { data: catalog, isLoading } = useWorkAreaCatalogQuery(teamId);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const { data: storageStatus } = useStorageStatusQuery(authority.canManageStorage);
  const adapter = storageStatus?.current ?? workspaceSource ?? 'default';

  const serverAreas = catalog?.workAreas ?? [];
  const serverIds = new Set(serverAreas.map(a => a.workAreaId));
  const uniqueLocalAreas = localAreas.filter(a => !serverIds.has(a.workAreaId));
  const allAreas = [...serverAreas, ...uniqueLocalAreas];
  const allIds = allAreas.map(a => a.workAreaId);

  const { isEnabled, toggle, hasCustomSelection } = useEnabledWorkAreas(teamId, adapter);

  if (authority.canManageStorage && !storageStatus?.current) {
    return (
      <EngineeringEmpty>
        저장소가 연결되어 있지 않습니다. 저장소 탭에서 어댑터를 연결하면 작업 범주가 표시됩니다.
      </EngineeringEmpty>
    );
  }

  if (isLoading) {
    return <EngineeringEmpty>불러오는 중...</EngineeringEmpty>;
  }

  if (allAreas.length === 0) {
    return (
      <EngineeringEmpty>
        작업 범주가 없습니다. 저장소에 작업 범주 데이터를 추가하거나 새 작업 범주를 추가해 주세요.
      </EngineeringEmpty>
    );
  }

  return (
    <div className="eng-list">
      {allAreas.map(area => {
        const color = area.color ?? SCOPE_META[area.workAreaId]?.color ?? '#6366f1';
        const expanded = expandedId === area.workAreaId;
        const active = isEnabled(area.workAreaId);

        return (
          <EngineeringListRow
            key={area.workAreaId}
            title={area.label}
            description={area.description ?? ''}
            color={color}
            active={active}
            onToggleActive={authority.canWrite ? () => toggle(area.workAreaId, allIds) : undefined}
            expanded={expanded}
            onToggleExpanded={() =>
              setExpandedId(c => (c === area.workAreaId ? null : area.workAreaId))
            }
          >
            <div className="eng-detail-form">
              <div className="eng-detail-field">
                <span>이름</span>
                <span>{area.label}</span>
              </div>
              {area.description && (
                <div className="eng-detail-field">
                  <span>설명</span>
                  <span>{area.description}</span>
                </div>
              )}
              <div className="eng-detail-field">
                <span>문서 경로</span>
                <code>collab/documents/{area.workAreaId}/</code>
              </div>
            </div>
          </EngineeringListRow>
        );
      })}
      <p className="eng-list-hint">
        {hasCustomSelection
          ? '비활성화된 범주의 문서는 대시보드에서 숨겨집니다.'
          : '범주를 비활성화하면 대시보드에서 해당 범주 문서가 숨겨집니다.'}
      </p>
    </div>
  );
}

interface WorkAreaAddFormProps {
  onAdd: (area: WorkAreaDto) => void;
  onClose: () => void;
}

export function WorkAreaAddForm({ onAdd, onClose }: WorkAreaAddFormProps) {
  const [label, setLabel] = useState('');
  const [description, setDescription] = useState('');

  function submit() {
    const trimmedLabel = label.trim();
    if (!trimmedLabel) return;
    const workAreaId =
      trimmedLabel
        .toLowerCase()
        .replace(/\s+/g, '-')
        .replace(/[^a-z0-9-]/g, '') || `area-${Date.now()}`;
    onAdd({
      workAreaId,
      label: trimmedLabel,
      description: description.trim() || undefined,
    });
  }

  return (
    <div className="eng-inline-editor">
      <label className="eng-detail-field">
        <span>이름</span>
        <input
          autoFocus
          className="eng-input"
          value={label}
          placeholder="예: QA · 품질 관리"
          onChange={event => setLabel(event.target.value)}
          onKeyDown={event => event.key === 'Enter' && submit()}
        />
      </label>
      <label className="eng-detail-field">
        <span>설명</span>
        <input
          className="eng-input"
          value={description}
          placeholder="이 범주에서 수행하는 작업을 입력하세요."
          onChange={event => setDescription(event.target.value)}
          onKeyDown={event => event.key === 'Enter' && submit()}
        />
      </label>
      <div className="eng-detail-actions">
        <button type="button" className="eng-btn" onClick={onClose}>
          취소
        </button>
        <button
          type="button"
          className="eng-btn eng-btn--primary"
          disabled={!label.trim()}
          onClick={submit}
        >
          추가
        </button>
      </div>
    </div>
  );
}
