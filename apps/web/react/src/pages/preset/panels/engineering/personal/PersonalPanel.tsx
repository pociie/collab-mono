import { type CSSProperties, useEffect, useState } from 'react';
import { usePersonalSettingsQuery } from '@/application/queries/use-personal-settings-query';
import { useWorkAreaCatalogQuery } from '@/application/queries/use-work-area-catalog-query';
import { useMutationExecutor } from '@/application/mutations/use-mutation-executor';
import { updatePersonalSettingsWorkflow } from '@/application/workflows/update-personal-settings';
import { useProjectWorkspaceStore } from '@/stores/useProjectWorkspaceStore';
import { updateWorkspaceAssignedWorkAreas } from '@/stores/project-workspace-updates';
import { EngineeringSection } from '../components/EngineeringList';
import { SCOPE_META } from '../types';
import { AgentList } from '../team/AgentList';
import { ModelConnectionPanel } from './ModelConnectionPanel';
import { usePresetStore } from '../../../store/preset-store';
import { useTeamSessionAuthority } from '@/application/authorization/use-session-authority';

export function PersonalEngineeringSettings() {
  const userId = useProjectWorkspaceStore(s => s.currentUserId);
  const teamId = useProjectWorkspaceStore(s => s.activeTeamId);
  const authority = useTeamSessionAuthority(teamId || undefined);

  // role is not stored in the workspace snapshot — read from React Query cache
  const { data: settings } = usePersonalSettingsQuery(userId || undefined);
  const { data: catalog } = useWorkAreaCatalogQuery(teamId);

  // assignedWorkAreaIds: read from store for optimistic updates
  const myAreaIds = useProjectWorkspaceStore(s => s.assignedWorkAreaIds);
  const activeTeamId = useProjectWorkspaceStore(s => s.activeTeamId);
  const activeProjectId = useProjectWorkspaceStore(s => s.activeProjectId);

  const executor = useMutationExecutor();

  const [localRole, setLocalRole] = useState('');

  useEffect(() => {
    setLocalRole(settings?.role ?? '');
  }, [settings?.role]);

  const availableAreas = catalog?.workAreas ?? [];

  function buildScope() {
    return { teamId: activeTeamId, projectId: activeProjectId, userId };
  }

  function handleRoleBlur() {
    if (!userId || !authority.canWrite) return;
    const serverRole = settings?.role ?? '';
    if (localRole === serverRole) return;
    void executor.runSettled(updatePersonalSettingsWorkflow, {
      userId,
      scope: buildScope(),
      role: localRole,
    });
  }

  function handleToggleArea(workAreaId: string) {
    if (!userId || !authority.canWrite) return;
    const current = myAreaIds;
    const next = current.includes(workAreaId)
      ? current.filter(id => id !== workAreaId)
      : [...current, workAreaId];
    // Optimistic: update store immediately for responsive UI
    updateWorkspaceAssignedWorkAreas(next);
    executor
      .run(updatePersonalSettingsWorkflow, {
        userId,
        scope: buildScope(),
        assignedWorkAreaIds: next,
      })
      .catch(() => {
        // Rollback optimistic update on failure
        updateWorkspaceAssignedWorkAreas(current);
      });
  }

  const {
    personalAgents,
    updatePersonalAgent,
    addPersonalAgent,
    removePersonalAgent,
    reorderPersonalAgents,
  } = usePresetStore();

  return (
    <>
      <EngineeringSection
        title="내 프로파일"
        description="팀 설정 위에 적용되는 역할과 담당 범주를 관리합니다."
      >
        <div className="eng-settings-list">
          <label className="eng-setting-row">
            <span className="eng-setting-row__copy">
              <strong>내 역할</strong>
              <span>에이전트가 개인 작업을 해석할 때 사용하는 역할입니다.</span>
            </span>
            <input
              className="eng-input eng-input--compact"
              value={localRole}
              placeholder="예: 풀스택 개발자"
              onChange={event => setLocalRole(event.target.value)}
              onBlur={handleRoleBlur}
              disabled={!authority.canWrite}
            />
          </label>
          <div className="eng-setting-row eng-setting-row--stacked">
            <span className="eng-setting-row__copy">
              <strong>담당 범주</strong>
              <span>내 작업에서 우선적으로 사용할 팀 범주를 선택합니다.</span>
            </span>
            <div className="eng-scope-options">
              {availableAreas.map(area => {
                const active = myAreaIds.includes(area.workAreaId);
                const color = area.color ?? SCOPE_META[area.workAreaId]?.color ?? '#6366f1';
                return (
                  <button
                    key={area.workAreaId}
                    type="button"
                    className="eng-scope-option"
                    data-active={active ? 'true' : 'false'}
                    style={{ '--eng-row-color': color } as CSSProperties}
                    onClick={() => handleToggleArea(area.workAreaId)}
                    disabled={!authority.canWrite}
                  >
                    <span />
                    {area.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </EngineeringSection>

      <EngineeringSection
        title="개인 에이전트"
        description="팀 에이전트 설정을 상속해 개인 환경에 맞게 조정합니다."
        actionLabel="에이전트 추가"
        onAction={addPersonalAgent}
      >
        <AgentList
          agents={personalAgents}
          onUpdate={updatePersonalAgent}
          onRemove={removePersonalAgent}
          onAdd={addPersonalAgent}
          onReorder={reorderPersonalAgents}
        />
      </EngineeringSection>

      <EngineeringSection
        title="모델 연결"
        description="개인 에이전트가 사용할 모델 공급자와 인증 정보를 관리합니다."
      >
        <ModelConnectionPanel />
      </EngineeringSection>
    </>
  );
}
