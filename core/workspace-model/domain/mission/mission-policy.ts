import type { Mission, MissionDraftSeed } from './mission.js';

export const createMissionDraft = (seed: MissionDraftSeed): Mission => {
  const title = seed.title || seed.excerpt || '새 미션';

  return {
    mode: 'draft',
    title,
    status: 'discuss',
    phase: 'before_deploy',
    team: seed.team,
    source: {
      documentId: seed.documentId,
      documentTitle: seed.documentTitle,
      icon: seed.icon,
      anchorId: seed.anchorId,
      headingPath: seed.headingPath,
      excerpt: seed.excerpt,
    },
    goals: [
      {
        id: 'goal-draft-1',
        title,
        category: seed.category || 'Spec',
        artifacts: [],
      },
    ],
    collaborators: [],
    reviewers: [],
    previous: [],
    next: [],
  };
};
