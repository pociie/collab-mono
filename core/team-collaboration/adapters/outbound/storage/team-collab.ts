/**
 * teams.collab.yaml 파일 스키마
 *
 * 팀 멤버십·프로젝트 데이터를 Obsidian/Notion 저장소에서 읽기 위한 타입입니다.
 * 실제 Vault 또는 Notion 저장소의 teams.collab.yaml 문서 스키마입니다.
 */

export type ColabPresence = 'online' | 'away' | 'offline';
export type ColabMemberRole = 'owner' | 'member' | 'observer';
export type ColabProjectStatus = 'active' | 'archived';

export interface ColabTeamMember {
  userId: string;
  displayName: string;
  initials: string;
  color: string;
  presence: ColabPresence;
  title?: string;
  role: ColabMemberRole;
  activeMissionCount: number;
  completedMissionCount: number;
}

export interface ColabTeamProject {
  id: string;
  name: string;
  description?: string;
  color?: string;
  status: ColabProjectStatus;
  repositoryCount: number;
  activeAgentCount: number;
  activeWorkAreaCount: number;
}

export interface ColabTeamRecord {
  id: string;
  name: string;
  short: string;
  accent: string;
  language: string;
  role: string;
  members: ColabTeamMember[];
  projects: ColabTeamProject[];
}

export interface ColabTeamRoster {
  version: number;
  /** 'collab-teams' is the new settings file format; 'team-roster' is the legacy roster.md format */
  kind: 'team-roster' | 'collab-teams';
  teams: ColabTeamRecord[];
}
