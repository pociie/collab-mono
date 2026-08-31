import type { TeamModelSettings } from '../../../../../domain/prompt-run/index.js';
import { describe, expect, it, vi } from 'vitest';
import type { AgentRuntimeUserProfile } from '@collab/feature-agent-runtime/read-model';
import type { RuntimeArtifactBundle } from '../../../../../domain/prompt-run/index.js';
import { PromptRunRuntimeMaterialReadiness } from './prompt-run-runtime-material-readiness.js';
import type { WorkspaceWriteAccessEvidence } from '../../../../ports/outbound/workspace/workspace-write-access-resolver.js';

function workspaceWriteAccessEvidence(): WorkspaceWriteAccessEvidence {
  return Object.freeze({
    hasWriteAccess: false,
    workspacePath: '/workspace/project',
    source: 'unavailable',
    evidenceRefs: Object.freeze([]),
  });
}

const profile: AgentRuntimeUserProfile = {
  kind: 'collab-agent-runtime-profile',
  version: 1,
  scope: 'personal',
  profileId: 'active',
  userId: 'user-1',
  generatedAt: '2026-06-30T00:00:00.000Z',
  activeTeamId: 'team-1',
  activeProjectId: 'project-1',
  assignedWorkAreaIds: ['front'],
  overrides: [],
  modelConnections: [{ providerId: 'openai', authenticated: true }],
};

const teamSettings: TeamModelSettings = {
  modelProviders: [{ id: 'openai', kind: 'openai', models: ['gpt-test'] }],
  modelAuth: [
    {
      providerId: 'openai',
      authenticated: true,
      toolPolicy: { workspaceEdit: 'proposalOnly', webSearch: 'allowed' },
    },
  ],
  entries: [
    {
      agent: {
        id: 'writer',
        name: 'Writer',
        tier: 'team',
        scope: ['front'],
        skills: ['react'],
        mcpRefs: [
          {
            name: 'fs',
            serverName: 'fs',
            capabilitySnapshot: {
              tools: ['read_file'],
              resources: [],
              prompts: [],
              descriptorHash: 'hash-1',
            },
          },
        ],
      },
      policy: {
        allowModelOverride: true,
        allowInstructionAppend: true,
        requiresApproval: false,
        preferredModel: 'gpt-test',
      },
    },
  ],
  declarations: [],
};

const artifactBundle: RuntimeArtifactBundle = {
  source: 'compiled-artifact',
  scope: 'personal',
  entries: teamSettings.entries,
  skillPackages: [
    {
      name: 'loop-operation',
      packageRef: 'artifacts/agent-loop/work/workflow-pattern-execution/skill/loop-operation',
      descriptorPath:
        'artifacts/agent-loop/work/workflow-pattern-execution/skill/loop-operation/SKILL.md',
    },
  ],
  mcpServers: [
    {
      name: 'fs',
      capabilitySnapshot: {
        tools: ['read_file'],
        resources: [],
        prompts: [],
        descriptorHash: 'hash-1',
      },
    },
  ],
};

describe('PromptRunRuntimeMaterialReadiness', () => {
  it('prepares runtime profile, approved artifacts, routing knowledge, and routing context', async () => {
    const workspaceWriteAccess = workspaceWriteAccessEvidence();
    const readiness = await PromptRunRuntimeMaterialReadiness.from({
      agentRuntimeProfileReader: {
        read: vi.fn(async () => profile),
      },
      teamModelSettingsReader: {
        read: vi.fn(async () => teamSettings),
      },
      runtimeArtifactReader: {
        read: vi.fn(async () => artifactBundle),
      },
      mcpDescriptorApprovalCache: {
        read: vi.fn(async () => [
          {
            agentId: 'writer',
            serverName: 'fs',
            descriptorHash: 'hash-1',
            approvedAt: 123,
          },
        ]),
        write: vi.fn(),
      },
      routingKnowledgeRetriever: {
        retrieve: vi.fn(async () => ({
          provider: 'lightrag' as const,
          mode: 'hybrid' as const,
          query: 'Write docs',
          documentCount: 1,
          documents: [
            {
              id: 'doc-1',
              kind: 'policy',
              sourcePath: 'routing.md',
              title: 'Permission gate',
              tags: ['permission-gate'],
              policyHints: ['workspace_write_should_surface_permission_gate'],
              score: 0.8,
              excerpt: 'Use approval gate for writes.',
            },
          ],
          policyHints: ['workspace_write_should_surface_permission_gate'],
          similarScenarios: [],
          knownFailures: [],
        })),
      },
    }).prepare({
      userId: 'user-1',
      teamId: 'team-1',
      content: 'Write docs',
      workspaceWriteAccess,
      contextRefs: [{ kind: 'workspace_file', path: 'docs/a.md', name: 'a.md' }],
      taskRef: { id: 'task-1', label: 'Task' },
      qualitySnapshot: {
        profileCount: 1,
        pendingProposalCount: 0,
        pendingHandoffReloadRequestCount: 0,
        blockingHandoffReloadRequestCount: 0,
        handoffReloadRequests: [],
        profiles: [
          {
            declarationId: 'flow-1',
            observationCount: 1,
            urgentSignals: [
              {
                metricId: 'risk',
                status: 'warning',
                currentValue: 0.7,
                threshold: '0.5',
                trend: 'up',
              },
            ],
            pendingProposals: [],
            routeSummaries: [],
            routeRecommendations: [],
          },
        ],
      },
    });

    expect(readiness.workspaceWriteAccess).toBe(workspaceWriteAccess);
    expect(readiness.routingContext.workspace).toEqual({
      path: '/workspace/project',
      hasWriteAccess: false,
    });
    expect(readiness.agentRuntimeProfile).toBe(profile);
    expect(readiness.teamSettings.entries[0]?.agent.id).toBe('writer');
    expect(
      readiness.approvedArtifactBundle?.entries[0]?.agent.mcpRefs?.[0]?.capabilitySnapshot,
    ).toMatchObject({
      approvedDescriptorHash: 'hash-1',
    });
    expect(readiness.runtimeKnowledgeEvidence).toEqual([
      expect.objectContaining({
        id: 'doc-1',
        source: 'lightrag',
        riskSignals: ['permission_gate'],
      }),
    ]);
    expect(readiness.routingContext.request.contextRefKinds).toEqual(['workspace_file']);
    expect(readiness.routingContext.availableAgents[0]?.agentId).toBe('writer');
    expect(readiness.routingContext.availableTools.map(tool => tool.id)).toContain('web.search');
    expect(readiness.routingContextSummary).toMatchObject({
      agentCount: 1,
      knowledgeDocumentCount: 1,
      qualitySignalCount: 1,
      activeTaskStatus: 'running',
    });
    expect(readiness.artifactReadinessSummary).toEqual({
      status: 'skill_package_material_observed',
      source: 'compiled-artifact',
      scope: 'personal',
      skillPackageRefCount: 1,
      skillDescriptorPathCount: 1,
      mcpCapabilitySnapshotCount: 0,
      assistantHookTriggerCount: 0,
      assistantHookPathCount: 0,
    });
  });

  it('coordinates injected artifact and routing material readiness collaborators', async () => {
    const workspaceWriteAccess = workspaceWriteAccessEvidence();
    const approvedTeamSettings: TeamModelSettings = {
      ...teamSettings,
      entries: [],
    };
    const runtimeArtifactReadiness = {
      prepare: vi.fn(async () => ({
        runtimeArtifact: { snapshot: vi.fn() },
        approvedArtifactBundle: artifactBundle,
        teamSettings: approvedTeamSettings,
      })),
    };
    const routingMaterialReadiness = {
      prepare: vi.fn(async () => ({
        workspaceWriteAccess,
        routingKnowledge: { query: 'Write docs' },
        runtimeKnowledgeEvidence: [{ id: 'evidence-1' }],
        routingContext: { request: { content: 'Write docs' } },
        routingContextSummary: { knowledgeDocumentCount: 1 },
      })),
    };

    const readiness = await PromptRunRuntimeMaterialReadiness.from({
      agentRuntimeProfileReader: {
        read: vi.fn(async () => profile),
      },
      teamModelSettingsReader: {
        read: vi.fn(async () => teamSettings),
      },
      runtimeArtifactReader: {} as never,
      mcpDescriptorApprovalCache: {} as never,
      routingKnowledgeRetriever: {} as never,
      runtimeArtifactReadiness: runtimeArtifactReadiness as never,
      routingMaterialReadiness: routingMaterialReadiness as never,
    }).prepare({
      userId: 'user-1',
      teamId: 'team-1',
      content: 'Write docs',
      workspaceWriteAccess,
      contextRefs: [{ kind: 'workspace_file', path: 'docs/a.md', name: 'a.md' }],
      taskRef: { id: 'task-1', label: 'Task' },
    });

    expect(runtimeArtifactReadiness.prepare).toHaveBeenCalledWith({
      workspacePath: '/workspace/project',
      userId: 'user-1',
      teamId: 'team-1',
      teamSettings,
    });
    expect(routingMaterialReadiness.prepare).toHaveBeenCalledWith(
      expect.objectContaining({
        content: 'Write docs',
        workspaceWriteAccess,
        teamSettings: approvedTeamSettings,
        approvedArtifactBundle: artifactBundle,
      }),
    );
    expect(readiness).toMatchObject({
      agentRuntimeProfile: profile,
      approvedArtifactBundle: artifactBundle,
      artifactReadinessSummary: {
        status: 'skill_package_material_observed',
        skillPackageRefCount: 1,
        skillDescriptorPathCount: 1,
      },
      teamSettings: approvedTeamSettings,
      routingKnowledge: { query: 'Write docs' },
      runtimeKnowledgeEvidence: [{ id: 'evidence-1' }],
    });
    expect(readiness.workspaceWriteAccess).toBe(workspaceWriteAccess);
  });
});
