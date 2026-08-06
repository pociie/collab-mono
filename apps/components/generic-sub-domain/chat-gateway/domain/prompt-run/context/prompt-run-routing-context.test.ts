import { describe, expect, it } from 'vitest';
import { PromptRunRoutingContextProjection } from '../index.js';

describe('PromptRunRoutingContextProjection', () => {
  it('projects routing context from prompt request, team settings, artifacts, quality, and knowledge', () => {
    const projection = PromptRunRoutingContextProjection.from({
      content: 'Review and edit docs',
      attachments: [
        {
          name: 'notes.md',
          path: 'notes.md',
          content: 'content',
          mimeType: 'text/markdown',
        },
      ],
      contextRefs: [
        { kind: 'workspace_file' },
        { kind: 'workspace_file' },
        { kind: 'mission_doc' },
      ],
      workspacePath: '/workspace',
      hasWriteAccess: false,
      taskRef: {
        id: 'task-1',
        status: 'running',
        label: 'Docs task',
      },
      teamSettings: {
        modelAuth: [
          {
            providerId: 'openai',
            toolPolicy: {
              webSearch: 'allowed',
              workspaceEdit: 'proposalOnly',
              shellCommand: 'readOnly',
            },
          },
        ],
        entries: [
          {
            agent: {
              id: 'team-writer',
              tier: 'team',
              scope: ['docs'],
              instructions: 'Write documentation',
              skills: ['markdown'],
              mcps: ['filesystem'],
              assistantHooks: ['review'],
            },
            policy: {
              requiresApproval: false,
              preferredModel: 'gpt-5-mini',
            },
          },
        ],
      },
      artifactBundle: {
        entries: [
          {
            agent: {
              id: 'artifact-reviewer',
              name: 'Artifact Reviewer',
              tier: 'personal',
              scope: ['quality'],
              instructions: 'Review QA and security',
              skills: ['audit'],
              mcps: [],
              assistantHooks: [],
            },
            policy: {
              requiresApproval: true,
              preferredModel: 'gpt-5',
            },
          },
        ],
        mcpServers: [
          {
            name: 'filesystem',
            capabilitySnapshot: {
              tools: ['read_file', 'write_file'],
            },
          },
        ],
      },
      qualitySnapshot: {
        profiles: [
          {
            declarationId: 'flow-1',
            urgentSignals: [
              {
                metricId: 'coverage',
                status: 'warning',
                currentValue: 0.42,
                trend: 'down',
              },
            ],
          },
        ],
      },
      knowledge: {
        provider: 'local',
        mode: 'hybrid',
        documents: [
          {
            sourcePath: 'resources/plan.md',
            kind: 'plan',
            title: 'Plan',
            score: 0.9,
            tags: ['plan'],
            policyHints: ['approval'],
            excerpt: 'Use domain objects',
          },
        ],
        policyHints: ['workspace_write_should_surface_permission_gate'],
        similarScenarios: [],
        knownFailures: [],
      },
    });

    const context = projection.snapshot();

    expect(context.request).toEqual({
      content: 'Review and edit docs',
      attachments: [
        {
          name: 'notes.md',
          path: 'notes.md',
          mimeType: 'text/markdown',
        },
      ],
      contextRefKinds: ['workspace_file', 'mission_doc'],
    });
    expect(context.workspace).toMatchObject({
      path: '/workspace',
      hasWriteAccess: false,
    });
    expect(context.availableAgents).toEqual([
      expect.objectContaining({
        agentId: 'artifact-reviewer',
        label: 'Artifact Reviewer',
        role: 'quality',
        preferredTopologies: ['human_interrupt'],
        capabilities: expect.arrayContaining([
          'conversation.respond',
          'review.structured',
          'quality.evaluate',
          'approval.required',
        ]),
      }),
    ]);
    expect(context.availableTools).toEqual(
      expect.arrayContaining([
        { id: 'local.shell', status: 'available', source: 'team_settings' },
        { id: 'mcp.filesystem.read_file', status: 'available', source: 'runtime_artifact' },
        { id: 'mcp.filesystem.write_file', status: 'available', source: 'runtime_artifact' },
        { id: 'model.openai', status: 'available', source: 'team_settings' },
        { id: 'web.search', status: 'available', source: 'team_settings' },
        { id: 'workspace.edit.proposal', status: 'requires_approval', source: 'team_settings' },
      ]),
    );
    expect(context.qualitySignals).toEqual([
      {
        declarationId: 'flow-1',
        metricId: 'coverage',
        status: 'warning',
        currentValue: 0.42,
        trend: 'down',
      },
    ]);
    expect(projection.summary()).toEqual({
      agentCount: 1,
      topologyCount: 7,
      toolCount: 6,
      contextRefKinds: ['workspace_file', 'mission_doc'],
      qualitySignalCount: 1,
      knowledgeDocumentCount: 1,
      knowledgePolicyHintCount: 1,
      activeTaskStatus: 'running',
    });
  });
});
