import type { AdjustmentRequestAny, ShareSession } from '../adjustment/adjustment-request.js';
import type { VertexHierarchy } from '../hierarchy/vertex-hierarchy.js';
import type { AgentWorkflow, GoalWorkflowRef } from '../workflow/agent-workflow.js';
import type { PromptTemplate } from '../workflow/prompt-template.js';

export type GoalStatus = 'Not started' | 'In progress' | 'Done' | 'Blocked';

export type UI = {
  display?: 'inline' | 'card' | 'compact' | 'hidden';
  tone?: 'neutral' | 'info' | 'success' | 'warning' | 'danger';
  icon?: string;
  show?: string[];
};

export type Goal = {
  kind: 'Goal';
  ref?: string;
  id: string;
  vertexHierarchy: VertexHierarchy;
  title?: string;
  status?: GoalStatus;
  owner?: string;
  category?: string;
  order?: number;
  due?: string;
  dod?: string;
  agentWorkflow?: GoalWorkflowRef;
  previous: string[];
  next: string[];
  ui?: UI;
};

export type MissionStatus = 'discuss' | 'progress' | 'deployed' | 'paused' | 'closed';

export type Mission = {
  kind: 'Mission';
  ref?: string;
  id: string;
  vertexHierarchy: VertexHierarchy;
  title?: string;
  sourceBlockId?: string;
  sourceAnchor?: string;
  sourceHeadingPath?: string;
  sourceExcerpt?: string;
  sourceRevision?: string;
  status?: MissionStatus;
  owner?: string;
  ownerRole?: string;
  due?: string;
  collaborators: string[];
  reviewers: string[];
  agents: string[];
  category?: 'Spec' | 'Design' | 'Code' | 'QA' | 'Doc' | 'Report' | '기타';
  auto?: boolean;
  context?: string;
  report?: string;
  goals: Goal[];
  previous: string[];
  next: string[];
  ui?: UI;
};

export type BodyFormat = 'markdown' | 'notion-blocks' | 'mixed';

export type Doc = {
  kind: 'ActiveDoc';
  ref?: string;
  id: string;
  vertexHierarchy: VertexHierarchy;
  source: string;
  title?: string;
  team?: string;
  teamIcon?: string;
  projectId: string;
  workAreaId: string;
  dueDate: string;
  type?: string;
  sprint?: string;
  bodyFormat: BodyFormat;
  manifestPath?: string;
  manifestVersion?: number;
  syncedAt?: string;
  missions: Mission[];
  promptTemplates: PromptTemplate[];
  workflows: AgentWorkflow[];
  adjustmentRequests: AdjustmentRequestAny[];
  shareSessions: ShareSession[];
};
