import { useState } from 'react';
import type { WorkAreaDto } from '@collab/team-contracts';
import { usePresetStore } from '../../../store/preset-store';
import { EngineeringSection } from '../components/EngineeringList';
import { WorkAreaAddForm, WorkAreaList } from './WorkAreaList';
import { AgentList } from './AgentList';

export function TeamEngineeringSettings() {
  const [addingArea, setAddingArea] = useState(false);
  const [localWorkAreas, setLocalWorkAreas] = useState<WorkAreaDto[]>([]);
  const {
    teamAgents,
    updateTeamAgent,
    addTeamAgent,
    removeTeamAgent,
    reorderTeamAgents,
  } = usePresetStore();

  function handleAddLocalArea(area: WorkAreaDto) {
    setLocalWorkAreas(prev => [...prev, area]);
    setAddingArea(false);
  }

  return (
    <>
      <EngineeringSection
        title="작업 범주"
        description="팀에서 사용하는 작업 범주를 정의하고 관리합니다."
        actionLabel="작업 범주 추가"
        onAction={() => setAddingArea(true)}
      >
        {addingArea && (
          <WorkAreaAddForm
            onAdd={handleAddLocalArea}
            onClose={() => setAddingArea(false)}
          />
        )}
        <WorkAreaList localAreas={localWorkAreas} />
      </EngineeringSection>

      <EngineeringSection
        title="에이전트 설정"
        description="팀에서 공통으로 사용하는 에이전트 역할과 실행 지침을 관리합니다."
        actionLabel="에이전트 추가"
        onAction={addTeamAgent}
      >
        <AgentList
          agents={teamAgents}
          onUpdate={updateTeamAgent}
          onRemove={removeTeamAgent}
          onAdd={addTeamAgent}
          onReorder={reorderTeamAgents}
        />
      </EngineeringSection>
    </>
  );
}
