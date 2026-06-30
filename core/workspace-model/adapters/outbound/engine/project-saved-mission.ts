import {
  createDocumentHierarchyReader,
  createDocumentSequenceReader,
  type PreparedDocumentGraph,
} from '@collab/engine';
import type { Mission, MissionPhase, MissionStatus } from '../../../domain/mission/mission.js';

const phaseByStatus: Record<MissionStatus, MissionPhase> = {
  discuss: 'before_deploy',
  progress: 'deploying',
  deployed: 'deployed',
  paused: 'before_deploy',
  closed: 'done',
};

export const createMission = (
  prepared: PreparedDocumentGraph,
  missionId: string,
): Mission => {
  const mission = prepared.doc.missions.find((item) => item.id === missionId);
  const hierarchy = createDocumentHierarchyReader(prepared.graph);
  const sequence = createDocumentSequenceReader(prepared.graph);

  if (!mission) throw new Error(`Mission not found: ${missionId}`);
  hierarchy.requireVertex(missionId, 'Mission');

  const status = mission.status || 'discuss';

  return {
    mode: 'saved',
    id: mission.id,
    title: mission.title || '새 미션',
    status,
    phase: phaseByStatus[status],
    owner: mission.owner,
    due: mission.due,
    team: prepared.doc.team,
    source: {
      documentId: prepared.doc.id,
      documentTitle: prepared.doc.title,
      icon: prepared.doc.teamIcon,
      anchorId: mission.sourceAnchor,
      headingPath: mission.sourceHeadingPath ? [mission.sourceHeadingPath] : [],
      excerpt: mission.sourceExcerpt,
    },
    goals: mission.goals.map((goal) => ({
      id: goal.id,
      title: goal.title || '',
      category: goal.category,
      status: goal.status,
      owner: goal.owner,
      dod: goal.dod,
      workflowId: goal.agentWorkflow?.workflowId,
      artifacts: [],
    })),
    collaborators: mission.collaborators,
    reviewers: mission.reviewers,
    previous: sequence.getPreviousIds(mission.id),
    next: sequence.getNextIds(mission.id),
  };
};
