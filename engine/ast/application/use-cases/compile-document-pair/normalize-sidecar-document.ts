import type {
  AdjustmentArtifact,
  AdjustmentField,
  AdjustmentInteraction,
  AdjustmentOption,
  AdjustmentReviewItem,
} from '../../../domain/adjustment/adjustment-interaction.js';
import type {
  AdjustmentRequestAny,
  ShareSession,
} from '../../../domain/adjustment/adjustment-request.js';
import type { InteractionKind } from '../../../domain/adjustment/adjustment-interaction-visitor.js';
import type { Doc, Goal, Mission } from '../../../domain/document/active-document.js';
import type {
  Edge,
  VertexHierarchy,
  VertexType,
} from '../../../domain/hierarchy/vertex-hierarchy.js';
import type { PromptTemplate } from '../../../domain/workflow/prompt-template.js';
import type { AgentWorkflow } from '../../../domain/workflow/agent-workflow.js';

export type NormalizedDocument = {
  doc: Doc;
  declaredEdges: Edge[];
};

const strings = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];

const object = (value: unknown): Record<string, unknown> | undefined =>
  value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;

const identifier = (value: unknown, fallback: string): string =>
  typeof value === 'string' && value.trim() ? value : fallback;

const normalizeVertexHierarchy = (
  value: Partial<VertexHierarchy> | undefined,
  fallback: {
    vertexId: string;
    type: VertexType;
    rootId: string;
    parentId: string | null;
    depth: number;
    path: string[];
    order?: number;
  },
): VertexHierarchy => ({
  vertexId: identifier(value?.vertexId, fallback.vertexId),
  ref: value?.ref,
  type: value?.type ?? fallback.type,
  rootId: identifier(value?.rootId, fallback.rootId),
  parentId: value?.parentId === undefined ? fallback.parentId : value.parentId,
  depth: typeof value?.depth === 'number' ? value.depth : fallback.depth,
  path: Array.isArray(value?.path) ? strings(value.path) : fallback.path,
  order: typeof value?.order === 'number' ? value.order : fallback.order,
  tags: strings(value?.tags),
});

const normalizeGoal = (
  value: Partial<Goal>,
  missionId: string,
  rootId: string,
  index: number,
): Goal => {
  const id = identifier(value.id, `${missionId}-goal-${index + 1}`);
  return {
    ...value,
    kind: 'Goal',
    id,
    vertexHierarchy: normalizeVertexHierarchy(value.vertexHierarchy, {
      vertexId: id,
      type: 'Goal',
      rootId,
      parentId: missionId,
      depth: 2,
      path: [rootId, missionId, id],
      order: value.order ?? index + 1,
    }),
    previous: strings(value.previous),
    next: strings(value.next),
  };
};

const normalizeMission = (value: Partial<Mission>, rootId: string, index: number): Mission => {
  const id = identifier(value.id, `mission-${index + 1}`);
  const goals = Array.isArray(value.goals) ? value.goals : [];
  return {
    ...value,
    kind: 'Mission',
    id,
    vertexHierarchy: normalizeVertexHierarchy(value.vertexHierarchy, {
      vertexId: id,
      type: 'Mission',
      rootId,
      parentId: rootId,
      depth: 1,
      path: [rootId, id],
      order: index + 1,
    }),
    collaborators: strings(value.collaborators),
    reviewers: strings(value.reviewers),
    agents: strings(value.agents),
    goals: goals.map((goal, goalIndex) => normalizeGoal(goal, id, rootId, goalIndex)),
    previous: strings(value.previous),
    next: strings(value.next),
  };
};

const normalizeArtifacts = (value: unknown): AdjustmentArtifact[] =>
  Array.isArray(value) ? (value as AdjustmentArtifact[]) : [];

const normalizeOptions = (value: unknown): AdjustmentOption[] =>
  Array.isArray(value)
    ? value.map(option => {
        const typed = option as AdjustmentOption;
        return {
          ...typed,
          artifacts: normalizeArtifacts(typed.artifacts),
          references: Array.isArray(typed.references) ? typed.references : [],
        };
      })
    : [];

const normalizeSelectableInteraction = (
  interaction: Record<string, unknown>,
  kind: 'single_select' | 'visual_select' | 'code_direction',
): AdjustmentInteraction => ({
  ...interaction,
  kind,
  options: normalizeOptions(interaction.options),
});

const normalizeInteractionByKind = {
  single_select: interaction => normalizeSelectableInteraction(interaction, 'single_select'),
  visual_select: interaction => normalizeSelectableInteraction(interaction, 'visual_select'),
  code_direction: interaction => normalizeSelectableInteraction(interaction, 'code_direction'),
  qa_review: interaction => ({
    ...interaction,
    kind: 'qa_review',
    items: Array.isArray(interaction.items)
      ? interaction.items.map(item => {
          const typed = item as AdjustmentReviewItem;
          return { ...typed, artifacts: normalizeArtifacts(typed.artifacts) };
        })
      : [],
  }),
  form: interaction => ({
    ...interaction,
    kind: 'form',
    fields: Array.isArray(interaction.fields)
      ? interaction.fields.map(field => {
          const typed = field as AdjustmentField;
          return { ...typed, options: normalizeOptions(typed.options) };
        })
      : [],
  }),
} satisfies Record<
  InteractionKind,
  (interaction: Record<string, unknown>) => AdjustmentInteraction
>;

const normalizeInteraction = (value: unknown): AdjustmentInteraction | undefined => {
  const interaction = object(value);
  const kind = interaction?.kind;
  if (!interaction || typeof kind !== 'string') return undefined;
  return normalizeInteractionByKind[kind as InteractionKind]?.(interaction);
};

const normalizeAdjustmentRequests = (value: unknown): AdjustmentRequestAny[] => {
  if (!Array.isArray(value)) return [];
  return value.map(request => {
    const typed = request as AdjustmentRequestAny;
    return {
      ...typed,
      options: normalizeOptions(typed.options),
      interaction: normalizeInteraction(typed.interaction),
    } as AdjustmentRequestAny;
  });
};

const normalizeWorkflows = (value: unknown): AgentWorkflow[] =>
  Array.isArray(value)
    ? value.map(workflow => {
        const typed = workflow as AgentWorkflow;
        return { ...typed, steps: Array.isArray(typed.steps) ? typed.steps : [] };
      })
    : [];

const normalizePromptTemplates = (value: unknown): PromptTemplate[] =>
  Array.isArray(value)
    ? value.map(template => {
        const typed = template as PromptTemplate;
        return {
          ...typed,
          inputs: strings(typed.inputs),
          outputSchema: {
            ...typed.outputSchema,
            required: strings(typed.outputSchema?.required),
            interactionKinds: strings(typed.outputSchema?.interactionKinds),
          },
        };
      })
    : [];

const normalizeShareSessions = (value: unknown): ShareSession[] =>
  Array.isArray(value)
    ? value.map(session => {
        const typed = session as ShareSession;
        return {
          ...typed,
          reviewers: strings(typed.reviewers),
          feedback: Array.isArray(typed.feedback) ? typed.feedback : [],
        };
      })
    : [];

export const normalizeSidecarDocument = (snapshot: unknown): NormalizedDocument => {
  const manifest = object(snapshot) ?? {};
  const rawDoc = object(manifest.doc) ?? {};
  const id = identifier(rawDoc.id, 'doc-draft');
  const missions = Array.isArray(manifest.missions) ? manifest.missions : [];

  const doc: Doc = {
    ...rawDoc,
    kind: 'ActiveDoc',
    id,
    source: typeof rawDoc.source === 'string' ? rawDoc.source : '',
    projectId: typeof rawDoc.projectId === 'string' ? rawDoc.projectId.trim() : '',
    workAreaId: typeof rawDoc.workAreaId === 'string' ? rawDoc.workAreaId.trim() : '',
    dueDate: typeof rawDoc.dueDate === 'string' ? rawDoc.dueDate.trim() : '',
    bodyFormat:
      rawDoc.bodyFormat === 'notion-blocks' || rawDoc.bodyFormat === 'mixed'
        ? rawDoc.bodyFormat
        : 'markdown',
    manifestVersion: typeof manifest.version === 'number' ? manifest.version : 1,
    vertexHierarchy: normalizeVertexHierarchy(
      rawDoc.vertexHierarchy as Partial<VertexHierarchy> | undefined,
      {
        vertexId: id,
        type: 'ActiveDoc',
        rootId: id,
        parentId: null,
        depth: 0,
        path: [id],
      },
    ),
    missions: missions.map((mission, index) =>
      normalizeMission(mission as Partial<Mission>, id, index),
    ),
    promptTemplates: normalizePromptTemplates(manifest.promptTemplates),
    workflows: normalizeWorkflows(manifest.workflows),
    adjustmentRequests: normalizeAdjustmentRequests(manifest.adjustmentRequests),
    shareSessions: normalizeShareSessions(manifest.shareSessions),
  };

  return {
    doc,
    declaredEdges: Array.isArray(manifest.edges) ? (manifest.edges as Edge[]) : [],
  };
};
