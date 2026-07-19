import type { CollabAgentMcpEnv } from '../context/env.js';
import { createHttpClient, type HttpClient } from './http-client.js';

export interface PersonalSettingsDto {
  userId: string;
  activeTeamId: string;
  activeProjectId: string;
  assignedWorkAreaIds: string[];
  role?: string;
  slotPluginMap?: Record<string, string[]>;
}

export interface ContextEvidenceSourceDto {
  kind:
    | 'workspace_setting'
    | 'workspace_file'
    | 'workspace_directory'
    | 'attached_file'
    | 'runtime_inspection'
    | 'runtime_manifest'
    | 'trace_event'
    | 'quality_profile'
    | 'metric_report'
    | 'routing_knowledge'
    | 'coordination_response';
  label: string;
  path?: string;
  sourceRef?: string;
  collection?: string;
  confidence?: number;
  policyStatus?: 'allowed' | 'needs_approval' | 'blocked';
  budgetStatus?: 'within_budget' | 'compact_required' | 'over_budget';
}

export interface TeamAgentSettingsDto {
  teamId: string;
  defaultModel: string;
  modelProviders: unknown[];
  entries: unknown[];
  declarations: unknown[];
  contextEvidence?: Record<string, readonly ContextEvidenceSourceDto[]>;
}

export interface WorkspaceContextDto {
  users: Array<{ userId: string; displayName: string }>;
  teams: Array<{ teamId: string; name: string; short: string; status: string }>;
  projects: Array<{
    projectId: string;
    teamId: string;
    name: string;
    status: string;
    activeWorkAreaIds: string[];
  }>;
  workAreas: Array<{
    workAreaId: string;
    label: string;
    color?: string;
    description?: string;
  }>;
  personalContext: PersonalSettingsDto;
}

export interface WorkspaceDocumentDto {
  id: string;
  title: string;
  teamId: string;
  projectId: string;
  workAreaId: string;
  dueDate: string;
  source: string;
  path?: string;
  summary?: string;
  missions?: unknown[];
}

export interface WorkspaceGoalDto {
  id: string;
  missionId: string;
  title: string;
  category?: string;
  status: string;
  progress: number;
  assigneeId?: string;
  assigneeName?: string;
  due?: string;
  eta?: string;
  fromDocId?: string;
}

export interface WorkspaceMissionDto {
  id: string;
  title: string;
  teamId: string;
  projectId: string;
  workAreaId?: string;
  status: string;
  source: string;
  fromDocId?: string;
  goals: WorkspaceGoalDto[];
}

export interface WorkspaceDataDto {
  revision: string;
  source: 'obsidian' | 'notion';
  syncedAt: string;
  documents: WorkspaceDocumentDto[];
  missions: WorkspaceMissionDto[];
  activeDocumentId?: string;
  diagnostics?: unknown[];
}

export interface DashboardOverviewDto {
  teamId: string;
  activeMissionId: string;
  documents: Array<{
    id: string;
    title: string;
    active: boolean;
    workAreaId: string;
    workAreaLabel: string;
    dueDate: string;
    source: string;
    candidateCount?: number;
  }>;
  activeDocument: {
    id: string;
    title: string;
    workAreaId: string;
    workAreaLabel: string;
    dueDate: string;
    source: string;
    candidateCount: number;
    blocks?: Array<{
      id: string;
      type: string;
      text: string;
      candidate?: boolean;
      extracted?: boolean;
    }>;
  };
  categories: unknown[];
  revision?: string;
  syncedAt?: string;
}

export interface CreateDocumentInput {
  teamId: string;
  projectId: string;
  workAreaId: string;
  title: string;
  dueDate: string;
  markdown: string;
}

export interface CreateDocumentResult {
  documentId: string;
  path: string;
  revision: string;
  syncedAt?: string;
}

export interface CollabClients {
  team: HttpClient;
  workspace: HttpClient;
  chat: HttpClient;
}

export function createCollabClients(env: CollabAgentMcpEnv): CollabClients {
  return {
    team: createHttpClient(env.teamApi),
    workspace: createHttpClient(env.workspaceApi),
    chat: createHttpClient(env.chatApi),
  };
}
