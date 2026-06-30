export interface DashboardDocumentView {
  id: string;
  title: string;
  active: boolean;
  workAreaId: string;
  workAreaLabel: string;
  dueDate: string;
  source: string;
  icon?: string;
  candidateCount?: number;
}

export interface DashboardMissionCardView {
  id: string;
  title: string;
  source: 'doc' | 'manual';
  fromDoc?: string;
  eta?: string;
  due?: string;
  suggestedAgentKinds: string[];
  assigneeName?: string;
  assigneeInitials?: string;
  assigneeColor?: string;
}

export interface DashboardDocumentCategoryView {
  id: string;
  label: string;
  color: string;
  documents: {
    id: string;
    title: string;
    summary: string;
    workAreaId: string;
    dueDate: string;
    source: string;
  }[];
  missions?: DashboardMissionCardView[];
}

export interface DashboardDocumentBlockView {
  id: string;
  type: 'h1' | 'h2' | 'paragraph' | 'bullet' | 'callout' | 'todo' | 'code' | 'meta';
  text: string;
  icon?: string;
  tone?: 'default' | 'primary' | 'warn';
  checked?: boolean;
  candidate?: boolean;
  extracted?: boolean;
}

export interface DashboardActiveDocumentView {
  id: string;
  title: string;
  workAreaId: string;
  workAreaLabel: string;
  dueDate: string;
  source: string;
  meta: string;
  candidateCount: number;
  /** IDs of blocks marked as mission candidates by the plugin transform. */
  candidateAnchorIds?: string[];
  lines: string[];
  icon?: string;
  updatedLabel?: string;
  blocks?: DashboardDocumentBlockView[];
}

export interface WorkspaceDashboardOverviewView {
  teamId: string;
  activeMissionId: string;
  categories: DashboardDocumentCategoryView[];
  documents: DashboardDocumentView[];
  activeDocument: DashboardActiveDocumentView;
  source?: 'obsidian' | 'notion';
  revision?: string;
  syncedAt?: string;
}

export interface WorkspaceDashboardOverviewReader {
  read(teamId: string, activeDocId?: string): Promise<WorkspaceDashboardOverviewView>;
}
