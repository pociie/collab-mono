import type {
  CollabAgentEntry,
  ContextEvidenceSource,
  LocalWorkflowDeclaration,
  ModelAuthEntry,
  ModelProvider,
  PersonalAgentOverride,
} from '@collab/team-contracts';

/**
 * Minimal storage contracts — Section 4 (SSD-16, SSD-17, SSD-18, SSD-19)
 *
 * These types represent ONLY what is persisted in the canonical storage layer
 * (Obsidian YAML or Notion database). Derived values are explicitly excluded:
 *
 *   User      — email, initials, color are computed; NOT stored
 *   Membership — title, missionCounts, presence are projected; NOT stored
 *   Project   — repositoryCount, activeAgentCount are projected; NOT stored
 */

// ── Storage entities ──────────────────────────────────────────────────────────

export interface CollabUser {
  userId: string;
  displayName: string;
}

export interface CollabTeam {
  teamId: string;
  name: string;
  short: string;
  accent: string;
  language: string;
  status: 'active' | 'archived';
}

export type CollabMemberRole = 'owner' | 'member' | 'observer';

export interface CollabTeamMembership {
  teamId: string;
  userId: string;
  role: CollabMemberRole;
}

export interface CollabProject {
  projectId: string;
  teamId: string;
  name: string;
  description?: string;
  color?: string;
  status: 'active' | 'archived';
  activeWorkAreaIds: string[];
}

export interface CollabPersonalSettings {
  userId: string;
  activeTeamId: string;
  activeProjectId: string;
  assignedWorkAreaIds: string[];
  role?: string;
  slotPluginMap?: Record<string, string[]>;
  workflowOverrides?: PersonalAgentOverride[];
  modelAuth?: ModelAuthEntry[];
}

export interface CollabAgentsFile {
  kind: 'collab-agents';
  version: number;
  defaultModel: string;
  modelProviders: ModelProvider[];
  agents: CollabAgentEntry[];
  workflows: LocalWorkflowDeclaration[];
  contextEvidence?: Record<string, readonly ContextEvidenceSource[]>;
}

export interface CollabWorkArea {
  workAreaId: string;
  label: string;
  description?: string;
  color?: string;
  order?: number;
}

// ── Settings file envelopes ───────────────────────────────────────────────────

export interface CollabUsersFile {
  kind: 'collab-users';
  version: number;
  users: CollabUser[];
}

export interface CollabTeamsFile {
  kind: 'collab-teams';
  version: number;
  teams: CollabTeam[];
}

export interface CollabMembershipsFile {
  kind: 'collab-memberships';
  version: number;
  memberships: CollabTeamMembership[];
}

export interface CollabProjectsFile {
  kind: 'collab-projects';
  version: number;
  projects: CollabProject[];
}

export interface CollabPersonalSettingsFile {
  kind: 'collab-personal-settings';
  version: number;
  settings: CollabPersonalSettings[];
}

export interface CollabWorkAreasFile {
  kind: 'collab-work-areas';
  version: number;
  workAreas: CollabWorkArea[];
}

// ── Display helpers (computed, not stored) ────────────────────────────────────

const AVATAR_PALETTE = [
  '#818cf8', '#a78bfa', '#c4b5fd', '#7c3aed',
  '#34d399', '#6ee7b7', '#059669', '#047857',
  '#fbbf24', '#fb923c', '#f87171', '#60a5fa',
];

/** Derives initials from a display name (first char of each word, max 2). */
export function computeInitials(displayName: string): string {
  return displayName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(w => w[0]?.toUpperCase() ?? '')
    .join('');
}

/** Derives a stable avatar color from a userId string. */
export function computeAvatarColor(userId: string): string {
  let hash = 0;
  for (let i = 0; i < userId.length; i++) {
    hash = (hash * 31 + userId.charCodeAt(i)) >>> 0;
  }
  return AVATAR_PALETTE[hash % AVATAR_PALETTE.length]!;
}
