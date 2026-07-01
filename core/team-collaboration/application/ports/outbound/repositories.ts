import type { Team } from '../../../domain/team/team.js';
import type { Project } from '../../../domain/project/project.js';
import type { HarnessConfig } from '../../../domain/harness/harness-config.js';

export interface TeamRepository {
  findById(id: string): Team | undefined;
  findAll(): Team[];
  findByMember(userId: string): Team[];
  save(team: Team): void;
}

export interface ProjectRepository {
  findById(id: string): Project | undefined;
  findByTeam(teamId: string): Project[];
  save(project: Project): void;
}

export interface HarnessConfigRepository {
  findByTeam(teamId: string): HarnessConfig | undefined;
  save(config: HarnessConfig): void;
}
