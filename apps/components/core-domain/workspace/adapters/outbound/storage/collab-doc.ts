export type ColabMissionStatus = 'deployed' | 'active' | 'pending';
export type ColabWorkflowStatus = 'done' | 'active' | 'pending';

export interface ColabGoal {
  id: string;
  title: string;
  category: string;
  dod?: string;
  order: number;
  agentWorkflow?: { workflowId: string };
  due?: string;
  eta?: string;
  suggestedAgents?: string[];
  assignee?: {
    name: string;
    initials?: string;
    color?: string;
  };
}

export interface ColabMission {
  id: string;
  title: string;
  status?: ColabMissionStatus;
  sourceAnchor?: string;
  previous?: string[];
  goals: ColabGoal[];
}

export interface ColabStep {
  id: string;
  agent?: string;
  status: ColabWorkflowStatus;
}

export interface ColabWorkflow {
  id: string;
  goalId: string;
  missionId: string;
  status: ColabWorkflowStatus;
  primaryAgent?: string;
  steps: ColabStep[];
}

export interface ColabDoc {
  version: number;
  doc: {
    id: string;
    source?: string;
    title: string;
    projectId: string;
    workAreaId: string;
    dueDate: string;
    bodyFormat?: string;
    syncedAt?: string;
    icon?: string;
    teamId?: string;
  };
  missions: ColabMission[];
  workflows?: ColabWorkflow[];
  blocks?: {
    id: string;
    type:
      | 'h1'
      | 'h2'
      | 'h3'
      | 'h4'
      | 'h5'
      | 'h6'
      | 'paragraph'
      | 'bullet'
      | 'list'
      | 'callout'
      | 'todo'
      | 'code'
      | 'table'
      | 'divider'
      | 'mission'
      | 'raw';
    text: string;
    markdown?: string;
    ordered?: boolean;
    items?: string[];
    language?: string;
    icon?: string;
    tone?: 'default' | 'primary' | 'warn';
    checked?: boolean;
    candidate?: boolean;
  }[];
}
