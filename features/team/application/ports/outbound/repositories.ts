import type { Team } from '../../../domain/index.js';
import type { Project } from '../../../domain/index.js';
import type { HarnessConfig } from '../../../domain/index.js';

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
