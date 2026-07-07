import type { ProjectStatus } from './project-status.js';
import type { RepositoryConnection } from './repository-connection.js';
import type { KnowledgeSource } from './knowledge-source.js';

export type Project = {
  readonly id: string;
  readonly teamId: string;
  readonly name: string;
  readonly description?: string;
  readonly color?: string;
  readonly status: ProjectStatus;
  readonly connections: ReadonlyArray<RepositoryConnection>;
  readonly knowledgeSources: ReadonlyArray<KnowledgeSource>;
  readonly activeAgentIds: ReadonlyArray<string>;       // features/agent-runtime AgentDefinition ID
  readonly activeWorkAreaIds: ReadonlyArray<string>;    // built-in WorkArea ID + custom WorkArea ID
  readonly createdAt: Date;
};

// ── Domain Errors ─────────────────────────────────────────────────────────────

export class ConfigurationFrozenError extends Error {
  constructor(projectId: string) {
    super(`Project is archived and cannot be modified: ${projectId}`);
    this.name = 'ConfigurationFrozenError';
  }
}

export class ConnectionNotFoundError extends Error {
  constructor(connectionId: string) {
    super(`Repository connection not found: ${connectionId}`);
    this.name = 'ConnectionNotFoundError';
  }
}

export class KnowledgeSourceNotFoundError extends Error {
  constructor(sourceId: string) {
    super(`Knowledge source not found: ${sourceId}`);
    this.name = 'KnowledgeSourceNotFoundError';
  }
}

// ── Domain Functions ──────────────────────────────────────────────────────────

export const projectEnrolled = (
  id: string,
  teamId: string,
  name: string,
  createdAt: Date,
  options?: { description?: string; color?: string },
): Project => ({
  id,
  teamId,
  name,
  description: options?.description,
  color: options?.color,
  status: 'active',
  connections: [],
  knowledgeSources: [],
  activeAgentIds: [],
  activeWorkAreaIds: [],
  createdAt,
});

export const projectArchived = (project: Project): Project => {
  if (project.status === 'archived') return project;
  return { ...project, status: 'archived' };
};

export const repositoryConnected = (
  project: Project,
  connection: RepositoryConnection,
): Project => {
  if (project.status === 'archived') throw new ConfigurationFrozenError(project.id);
  return { ...project, connections: [...project.connections, connection] };
};

export const repositoryDisconnected = (
  project: Project,
  connectionId: string,
): Project => {
  if (!project.connections.some(c => c.id === connectionId)) {
    throw new ConnectionNotFoundError(connectionId);
  }
  return {
    ...project,
    connections: project.connections.filter(c => c.id !== connectionId),
  };
};

export const knowledgeSourceAttached = (
  project: Project,
  source: KnowledgeSource,
): Project => {
  if (project.status === 'archived') throw new ConfigurationFrozenError(project.id);
  return { ...project, knowledgeSources: [...project.knowledgeSources, source] };
};

export const knowledgeSourceDetached = (
  project: Project,
  sourceId: string,
): Project => {
  if (!project.knowledgeSources.some(s => s.id === sourceId)) {
    throw new KnowledgeSourceNotFoundError(sourceId);
  }
  return {
    ...project,
    knowledgeSources: project.knowledgeSources.filter(s => s.id !== sourceId),
  };
};

export const agentActivated = (project: Project, agentId: string): Project => {
  if (project.status === 'archived') throw new ConfigurationFrozenError(project.id);
  if (project.activeAgentIds.includes(agentId)) return project;
  return { ...project, activeAgentIds: [...project.activeAgentIds, agentId] };
};

export const agentDeactivated = (project: Project, agentId: string): Project => {
  return {
    ...project,
    activeAgentIds: project.activeAgentIds.filter(id => id !== agentId),
  };
};

export const workAreaEnabled = (project: Project, areaId: string): Project => {
  if (project.status === 'archived') throw new ConfigurationFrozenError(project.id);
  if (project.activeWorkAreaIds.includes(areaId)) return project;
  return { ...project, activeWorkAreaIds: [...project.activeWorkAreaIds, areaId] };
};

export const workAreaDisabled = (project: Project, areaId: string): Project => {
  return {
    ...project,
    activeWorkAreaIds: project.activeWorkAreaIds.filter(id => id !== areaId),
  };
};
