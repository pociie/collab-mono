import { describe, expect, it } from 'vitest';
import { createMissionDraft } from '../domain/mission/mission-policy.js';
import { createMission } from '../adapters/outbound/engine/project-saved-mission.js';
import type { Document } from '../domain/document/document.js';

const prepared = {
  doc: {
    kind: 'ActiveDoc',
    id: 'doc-sprint',
    source: 'sprint.md',
    title: 'Sprint Notes',
    team: 'Product Team',
    teamIcon: '📋',
    workAreaId: 'plan',
    dueDate: '2026-06-30',
    bodyFormat: 'markdown',
    vertexHierarchy: {
      vertexId: 'doc-sprint',
      type: 'ActiveDoc',
      rootId: 'doc-sprint',
      parentId: null,
      depth: 0,
      path: ['doc-sprint'],
    },
    missions: [
      {
        kind: 'Mission',
        id: 'mission-prd',
        title: '결제 모듈 PRD 작성',
        sourceAnchor: 'src-prd',
        sourceHeadingPath: '이번 주 해야 할 작업',
        sourceExcerpt: '결제 모듈 PRD 섹션 3 보강',
        status: 'discuss',
        due: '2026-06-03',
        collaborators: [],
        reviewers: [],
        agents: ['spec'],
        goals: [
          {
            kind: 'Goal',
            id: 'goal-error-map',
            title: '에러 케이스 목록화',
            category: 'Spec',
            agentWorkflow: {
              workflowId: 'workflow-error-map',
              primaryAgent: 'spec',
              trigger: 'onGoalStart',
            },
            previous: [],
            next: [],
            vertexHierarchy: {
              vertexId: 'goal-error-map',
              type: 'Goal',
              rootId: 'doc-sprint',
              parentId: 'mission-prd',
              depth: 2,
              path: ['doc-sprint', 'mission-prd', 'goal-error-map'],
            },
          },
        ],
        previous: ['mission-sdk'],
        next: [],
        vertexHierarchy: {
          vertexId: 'mission-prd',
          type: 'Mission',
          rootId: 'doc-sprint',
          parentId: 'doc-sprint',
          depth: 1,
          path: ['doc-sprint', 'mission-prd'],
        },
      },
    ],
    promptTemplates: [],
    workflows: [
      {
        id: 'workflow-error-map',
        goalId: 'goal-error-map',
        missionId: 'mission-prd',
        status: 'planned',
        primaryAgent: 'spec',
        steps: [],
      },
    ],
    adjustmentRequests: [],
    shareSessions: [],
  },
  edges: [],
  anchors: {},
  blocks: [],
  diagnostics: [],
  graph: {
    hierarchy: {
      rootId: 'doc-sprint',
      verticesById: {
        'doc-sprint': {
          vertexId: 'doc-sprint',
          type: 'ActiveDoc',
          rootId: 'doc-sprint',
          parentId: null,
          depth: 0,
          path: ['doc-sprint'],
        },
        'mission-prd': {
          vertexId: 'mission-prd',
          type: 'Mission',
          rootId: 'doc-sprint',
          parentId: 'doc-sprint',
          depth: 1,
          path: ['doc-sprint', 'mission-prd'],
        },
        'goal-error-map': {
          vertexId: 'goal-error-map',
          type: 'Goal',
          rootId: 'doc-sprint',
          parentId: 'mission-prd',
          depth: 2,
          path: ['doc-sprint', 'mission-prd', 'goal-error-map'],
        },
      },
      childrenByParentId: {
        'doc-sprint': ['mission-prd'],
        'mission-prd': ['goal-error-map'],
      },
      parentByVertexId: {
        'doc-sprint': null,
        'mission-prd': 'doc-sprint',
        'goal-error-map': 'mission-prd',
      },
      pathByVertexId: {
        'doc-sprint': ['doc-sprint'],
        'mission-prd': ['doc-sprint', 'mission-prd'],
        'goal-error-map': ['doc-sprint', 'mission-prd', 'goal-error-map'],
      },
    },
    edges: [],
    adjacency: {
      previousByVertexId: { 'mission-prd': ['mission-sdk'] },
      nextByVertexId: { 'mission-prd': ['mission-qa'] },
    },
  },
};

const document: Document = {
  id: 'doc-sprint',
  title: 'Sprint Notes',
  icon: '📋',
  workAreaId: 'plan',
  dueDate: '2026-06-30',
  markdown: '',
  blocks: [],
  anchors: {
    'src-prd': {
      id: 'src-prd',
      headingPath: ['이번 주 해야 할 작업'],
      excerpt: '결제 모듈 PRD 섹션 3 보강',
    },
  },
  diagnostics: [],
};

describe('Mission', () => {
  it('creates an editable draft from a document anchor seed', () => {
    const mission = createMissionDraft({
      documentId: document.id,
      documentTitle: document.title,
      anchorId: 'src-prd',
      headingPath: ['이번 주 해야 할 작업'],
      excerpt: '결제 모듈 PRD 섹션 3 보강',
    });

    expect(mission).toMatchObject({
      mode: 'draft',
      title: '결제 모듈 PRD 섹션 3 보강',
      goals: [{ title: '결제 모듈 PRD 섹션 3 보강' }],
    });
  });

  it('projects a saved mission without exposing engine internals', () => {
    const mission = createMission(prepared, 'mission-prd');

    expect(mission).toMatchObject({
      mode: 'saved',
      id: 'mission-prd',
      previous: ['mission-sdk'],
      next: ['mission-qa'],
      goals: [{ id: 'goal-error-map', category: 'Spec', workflowId: 'workflow-error-map' }],
    });
    expect(mission).not.toHaveProperty('vertexHierarchy');
    expect(mission).not.toHaveProperty('graph');
  });

  it('uses document anchors as mission draft entry points', () => {
    const anchor = document.anchors['src-prd'];
    const mission = createMissionDraft({
      documentId: document.id,
      documentTitle: document.title,
      anchorId: anchor.id,
      headingPath: anchor.headingPath,
      excerpt: anchor.excerpt,
    });

    expect(mission.mode).toBe('draft');
    expect(mission.source.anchorId).toBe('src-prd');
  });
});
