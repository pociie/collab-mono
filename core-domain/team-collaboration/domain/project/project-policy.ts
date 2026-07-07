import type { Project } from './project.js';
import type { RepositoryPurpose, RepositoryConnection } from './repository-connection.js';
import type { KnowledgeSource } from './knowledge-source.js';

export const isConfigurable = (project: Project): boolean =>
  project.status === 'active';

export const isAgentActive = (project: Project, agentId: string): boolean =>
  project.activeAgentIds.includes(agentId);

export const isWorkAreaEnabled = (project: Project, areaId: string): boolean =>
  project.activeWorkAreaIds.includes(areaId);

export const hasConnection = (project: Project, purpose: RepositoryPurpose): boolean =>
  project.connections.some(c => c.purpose === purpose);

export const connectionOf = (
  project: Project,
  connectionId: string,
): RepositoryConnection | undefined =>
  project.connections.find(c => c.id === connectionId);

export const knowledgeSourceOf = (
  project: Project,
  sourceId: string,
): KnowledgeSource | undefined =>
  project.knowledgeSources.find(s => s.id === sourceId);
