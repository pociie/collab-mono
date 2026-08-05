import type { TeamModelSettings } from '../../../../../domain/prompt-run/index.js';
import { describe, expect, it, vi } from 'vitest';
import type { RuntimeArtifactBundle } from '../../../../../domain/prompt-run/index.js';
import { PromptRunRoutingMaterialReadiness } from './prompt-run-routing-material-readiness.js';
import type { WorkspaceWriteAccessEvidence } from '../../../../ports/outbound/workspace/workspace-write-access-resolver.js';

function workspaceWriteAccessEvidence(): WorkspaceWriteAccessEvidence {
  return Object.freeze({
    hasWriteAccess: false,
    workspacePath: '/workspace/project',
    source: 'unavailable',
    evidenceRefs: Object.freeze([]),
  });
}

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
};

describe('PromptRunRoutingMaterialReadiness', () => {
  it('retrieves routing knowledge and projects runtime routing material', async () => {
    const workspaceWriteAccess = workspaceWriteAccessEvidence();
    const routingKnowledgeRetriever = {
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
    };

    const readiness = await PromptRunRoutingMaterialReadiness.from({
      routingKnowledgeRetriever,
    }).prepare({
      content: 'Write docs',
      workspaceWriteAccess,
      contextRefs: [{ kind: 'workspace_file', path: 'docs/a.md', name: 'a.md' }],
      taskRef: { id: 'task-1', label: 'Task' },
      teamSettings,
      approvedArtifactBundle: artifactBundle,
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

    expect(routingKnowledgeRetriever.retrieve).toHaveBeenCalledWith({
      content: 'Write docs',
      workspacePath: '/workspace/project',
      contextRefKinds: ['workspace_file'],
    });
    expect(readiness.runtimeKnowledgeEvidence).toEqual([
      expect.objectContaining({
        id: 'doc-1',
        source: 'lightrag',
        riskSignals: ['permission_gate'],
      }),
    ]);
    expect(readiness.workspaceWriteAccess).toBe(workspaceWriteAccess);
    expect(readiness.routingContext.workspace).toEqual({
      path: '/workspace/project',
      hasWriteAccess: false,
    });
    expect(readiness.routingContext.request.contextRefKinds).toEqual(['workspace_file']);
    expect(readiness.routingContext.availableAgents[0]?.agentId).toBe('writer');
    expect(readiness.routingContextSummary).toMatchObject({
      agentCount: 1,
      knowledgeDocumentCount: 1,
      qualitySignalCount: 1,
      activeTaskStatus: 'running',
    });
  });
});
